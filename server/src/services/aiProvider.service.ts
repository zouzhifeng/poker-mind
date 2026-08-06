import { readFile } from 'node:fs/promises'
import { config } from '../config'

export class AiProviderError extends Error {
  constructor(
    message: string,
    public readonly retryable = false,
    public readonly statusCode?: number,
  ) {
    super(message)
    this.name = 'AiProviderError'
  }
}

interface DeepSeekResponse {
  choices?: { message?: { content?: string | null } }[]
  usage?: { prompt_tokens?: number; completion_tokens?: number }
}

export interface AiProviderResult {
  content: string
  inputTokens: number | null
  outputTokens: number | null
  attempts: number
}

async function readApiKey() {
  try {
    const key = (await readFile(config.ai.apiKeyFile, 'utf8')).trim()
    if (!key) throw new Error('empty')
    return key
  } catch {
    throw new AiProviderError('AI API Key 未配置', false)
  }
}

export async function assertAiConfigured() {
  if (!config.ai.enabled) throw new AiProviderError('AI 复盘功能未启用', false)
  await readApiKey()
}

function safeProviderMessage(status: number) {
  if (status === 401 || status === 403) return 'AI 服务认证失败，请检查 API Key'
  if (status === 429) return 'AI 服务当前请求较多，请稍后重试'
  if (status >= 500) return 'AI 服务暂时不可用，请稍后重试'
  return 'AI 服务拒绝了本次请求'
}

async function requestOnce(systemPrompt: string, userPrompt: string): Promise<AiProviderResult> {
  const apiKey = await readApiKey()
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), config.ai.timeoutMs)

  try {
    const response = await fetch(`${config.ai.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: config.ai.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        stream: false,
        response_format: { type: 'json_object' },
        thinking: { type: 'enabled' },
        reasoning_effort: 'high',
        max_tokens: config.ai.maxOutputTokens,
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new AiProviderError(
        safeProviderMessage(response.status),
        response.status === 429 || response.status >= 500,
        response.status,
      )
    }

    const payload = await response.json() as DeepSeekResponse
    const content = payload.choices?.[0]?.message?.content?.trim()
    if (!content) throw new AiProviderError('AI 返回了空结果，请重新分析', true)
    return {
      content,
      inputTokens: payload.usage?.prompt_tokens ?? null,
      outputTokens: payload.usage?.completion_tokens ?? null,
      attempts: 1,
    }
  } catch (error) {
    if (error instanceof AiProviderError) throw error
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AiProviderError('AI 分析超时，请稍后重试', false)
    }
    throw new AiProviderError('无法连接 AI 服务，请稍后重试', true)
  } finally {
    clearTimeout(timeout)
  }
}

export async function requestAiReview(systemPrompt: string, userPrompt: string) {
  let lastError: AiProviderError | null = null
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const result = await requestOnce(systemPrompt, userPrompt)
      return { ...result, attempts: attempt }
    } catch (error) {
      lastError = error instanceof AiProviderError
        ? error
        : new AiProviderError('AI 服务调用失败', false)
      if (!lastError.retryable || attempt === 2) break
    }
  }
  throw lastError || new AiProviderError('AI 服务调用失败', false)
}
