<template>
  <div class="min-h-screen bg-gray-100">
    <div class="bg-white shadow">
      <div class="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div class="flex items-center gap-4">
          <router-link to="/" class="text-sm text-gray-500 hover:text-gray-700">← 返回</router-link>
          <h1 class="text-lg font-bold">AI 分析日志</h1>
        </div>
      </div>
    </div>

    <div class="max-w-6xl mx-auto px-4 py-6">
      <div class="mb-4 flex flex-wrap items-center gap-3">
        <select
          v-model="status"
          class="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white"
          @change="reload"
        >
          <option value="">全部状态</option>
          <option value="pending">等待中</option>
          <option value="running">进行中</option>
          <option value="completed">已完成</option>
          <option value="failed">失败</option>
        </select>
        <input
          v-model="username"
          class="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-40"
          placeholder="按用户名搜索"
          @keyup.enter="reload"
        />
        <button class="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-blue-700" @click="reload">查询</button>
        <span class="ml-auto text-sm text-gray-500">共 {{ total }} 条</span>
      </div>

      <div class="bg-white rounded-lg shadow overflow-hidden">
        <table class="w-full text-sm">
          <thead class="bg-gray-50 text-left">
            <tr>
              <th class="px-4 py-3 font-medium text-gray-500">用户</th>
              <th class="px-4 py-3 font-medium text-gray-500">牌谱</th>
              <th class="px-4 py-3 font-medium text-gray-500">状态</th>
              <th class="px-4 py-3 font-medium text-gray-500">模型</th>
              <th class="px-4 py-3 font-medium text-gray-500">耗时</th>
              <th class="px-4 py-3 font-medium text-gray-500">Tokens</th>
              <th class="px-4 py-3 font-medium text-gray-500">尝试</th>
              <th class="px-4 py-3 font-medium text-gray-500">时间</th>
              <th class="px-4 py-3 font-medium text-gray-500">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="log in logs" :key="log.id" class="border-t border-gray-100 hover:bg-gray-50">
              <td class="px-4 py-3">
                <div class="font-medium">{{ log.user.nickname }}</div>
                <div class="text-xs text-gray-400">{{ log.user.username }}</div>
              </td>
              <td class="px-4 py-3">
                <div class="font-mono text-xs">{{ formatHand(log.handRecord.hand) }}</div>
                <div class="text-xs text-gray-400">{{ log.handRecord.position }}</div>
              </td>
              <td class="px-4 py-3">
                <span class="text-xs px-2 py-0.5 rounded-full" :class="statusClass(log.status)">
                  {{ statusLabel(log.status) }}
                </span>
              </td>
              <td class="px-4 py-3 text-xs text-gray-500">{{ log.model }}</td>
              <td class="px-4 py-3 text-xs text-gray-500">{{ log.durationMs != null ? `${log.durationMs}ms` : '—' }}</td>
              <td class="px-4 py-3 text-xs text-gray-500">{{ tokensLabel(log) }}</td>
              <td class="px-4 py-3 text-xs text-gray-500">{{ log.attempts }}</td>
              <td class="px-4 py-3 text-xs text-gray-500">{{ formatDate(log.createdAt) }}</td>
              <td class="px-4 py-3">
                <button class="text-xs text-blue-600 hover:underline" @click="showDetail(log)">详情</button>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="logs.length === 0" class="p-8 text-center text-gray-400">暂无日志</div>
      </div>

      <div class="mt-4 flex justify-center">
        <button
          class="px-4 py-1.5 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40"
          :disabled="page <= 1"
          @click="changePage(page - 1)"
        >上一页</button>
        <span class="px-4 py-1.5 text-sm text-gray-500">第 {{ page }} 页</span>
        <button
          class="px-4 py-1.5 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-40"
          :disabled="page * pageSize >= total"
          @click="changePage(page + 1)"
        >下一页</button>
      </div>
    </div>

    <!-- 详情弹窗 -->
    <div v-if="detail" class="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
      <div class="bg-white rounded-lg shadow-lg w-full max-w-2xl max-h-[85vh] overflow-y-auto">
        <div class="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <h3 class="font-semibold">AI 分析日志详情</h3>
          <button class="text-gray-400 hover:text-gray-700 text-xl" @click="detail = null">×</button>
        </div>
        <div class="p-6 space-y-4">
          <div class="grid grid-cols-2 gap-3 text-sm">
            <div><span class="text-gray-400">用户：</span>{{ detail.user.username }}（{{ detail.user.nickname }}）</div>
            <div><span class="text-gray-400">牌谱：</span><span class="font-mono">{{ formatHand(detail.handRecord.hand) }}</span> · {{ detail.handRecord.position }}</div>
            <div><span class="text-gray-400">状态：</span><span :class="statusClass(detail.status)">{{ statusLabel(detail.status) }}</span></div>
            <div><span class="text-gray-400">模型：</span>{{ detail.model }}</div>
            <div><span class="text-gray-400">Provider：</span>{{ detail.provider }}</div>
            <div><span class="text-gray-400">Prompt 版本：</span>{{ detail.promptVersion }}</div>
            <div><span class="text-gray-400">耗时：</span>{{ detail.durationMs != null ? `${detail.durationMs}ms` : '—' }}</div>
            <div><span class="text-gray-400">Tokens：</span>{{ detail.inputTokens != null ? `入 ${detail.inputTokens} / 出 ${detail.outputTokens}` : '—' }}</div>
            <div><span class="text-gray-400">尝试次数：</span>{{ detail.attempts }}</div>
            <div><span class="text-gray-400">创建时间：</span>{{ formatDate(detail.createdAt) }}</div>
            <div><span class="text-gray-400">完成时间：</span>{{ detail.completedAt ? formatDate(detail.completedAt) : '—' }}</div>
          </div>

          <div>
            <div class="text-sm font-medium text-gray-700 mb-1">公共牌</div>
            <div class="text-sm text-gray-500 font-mono">
              {{ [detail.handRecord.flop, detail.handRecord.turn, detail.handRecord.river].filter(Boolean).join(' ') || '—' }}
            </div>
          </div>

          <div>
            <div class="text-sm font-medium text-gray-700 mb-1">错误信息</div>
            <pre class="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-700 whitespace-pre-wrap">{{ detail.error || '（无错误）' }}</pre>
          </div>

          <div v-if="detail.rawResponse">
            <div class="text-sm font-medium text-gray-700 mb-1">AI 原始返回</div>
            <pre class="bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs text-gray-700 whitespace-pre-wrap max-h-72 overflow-y-auto">{{ detail.rawResponse }}</pre>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import * as adminApi from '../api/admin'
import type { AiAnalysisLog } from '../api/admin'

const logs = ref<AiAnalysisLog[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = 20
const status = ref('')
const username = ref('')
const detail = ref<AiAnalysisLog | null>(null)

const statusLabels: Record<string, string> = {
  pending: '等待中',
  running: '进行中',
  completed: '已完成',
  failed: '失败',
}

function statusLabel(s: string) {
  return statusLabels[s] || s
}

function statusClass(s: string) {
  const map: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-700',
    running: 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
    failed: 'bg-red-100 text-red-700',
  }
  return map[s] || 'bg-gray-100 text-gray-600'
}

function tokensLabel(log: AiAnalysisLog) {
  if (log.inputTokens == null) return '—'
  return `入 ${log.inputTokens} / 出 ${log.outputTokens ?? 0}`
}

function formatHand(hand: string) {
  const suitMap: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' }
  const parts = hand.match(/.{2}/g)
  return parts ? parts.map((p) => p[0] + (suitMap[p[1]] || p[1])).join(' ') : hand
}

function formatDate(d: string) {
  return new Date(d).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

async function reload() {
  page.value = 1
  await load()
}

async function load() {
  const result = await adminApi.fetchAiAnalysisLogs({
    page: page.value,
    pageSize,
    status: status.value || undefined,
    username: username.value || undefined,
  })
  logs.value = result.items
  total.value = result.total
}

async function changePage(p: number) {
  page.value = p
  await load()
}

function showDetail(log: AiAnalysisLog) {
  detail.value = log
}

onMounted(load)
</script>
