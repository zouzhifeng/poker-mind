import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { config } from '../config'
import { requestAiReview } from './aiProvider.service'

test('DeepSeek请求使用安全配置并在429后重试一次', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'poker-mind-ai-'))
  const keyFile = join(directory, 'key')
  await writeFile(keyFile, 'test-key\n', { mode: 0o600 })

  const original = { ...config.ai }
  const originalFetch = globalThis.fetch
  let calls = 0
  config.ai.apiKeyFile = keyFile
  config.ai.baseUrl = 'https://api.deepseek.test/'
  config.ai.model = 'deepseek-v4-flash'
  config.ai.timeoutMs = 1000

  globalThis.fetch = async (input, init) => {
    calls += 1
    assert.equal(input, 'https://api.deepseek.test/chat/completions')
    assert.equal((init?.headers as Record<string, string>).Authorization, 'Bearer test-key')
    const body = JSON.parse(String(init?.body))
    assert.equal(body.model, 'deepseek-v4-flash')
    assert.deepEqual(body.response_format, { type: 'json_object' })
    assert.deepEqual(body.thinking, { type: 'enabled' })
    assert.equal(body.reasoning_effort, 'high')
    assert.equal('temperature' in body, false)
    if (calls === 1) return new Response('{}', { status: 429 })
    return new Response(JSON.stringify({
      choices: [{ message: { content: '{"ok":true}' } }],
      usage: { prompt_tokens: 12, completion_tokens: 8 },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }

  try {
    const result = await requestAiReview('system', 'user')
    assert.equal(result.content, '{"ok":true}')
    assert.equal(result.attempts, 2)
    assert.equal(result.inputTokens, 12)
    assert.equal(result.outputTokens, 8)
  } finally {
    Object.assign(config.ai, original)
    globalThis.fetch = originalFetch
    await rm(directory, { recursive: true, force: true })
  }
})
