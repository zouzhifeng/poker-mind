<template>
  <n-card class="ai-review-card" :bordered="false">
    <template #header>
      <div class="review-heading">
        <span class="review-icon"><BrainCircuit :size="18" /></span>
        <div>
          <h2>AI 牌谱复盘</h2>
          <p>结合完整行动线进行逐街分析与范围推测</p>
        </div>
      </div>
    </template>

    <template v-if="analysis?.status === 'completed' && report" #header-extra>
      <div class="header-actions">
        <n-button size="small" secondary @click="copyMarkdown">
          <template #icon><Copy :size="15" /></template>
          复制 Markdown
        </n-button>
        <n-popconfirm @positive-click="reanalyze">
          <template #trigger>
            <n-button size="small" secondary>
              <template #icon><RefreshCw :size="15" /></template>
              重新分析
            </n-button>
          </template>
          将删除当前报告并重新调用模型，可能产生新的费用。是否继续？
        </n-popconfirm>
      </div>
    </template>

    <div v-if="initialLoading" class="review-state">
      <BrainCircuit :size="26" />
      <strong>正在读取复盘状态</strong>
    </div>

    <div v-else-if="!analysis" class="review-empty">
      <div class="empty-copy">
        <Sparkles :size="28" />
        <strong>从完整牌谱中发现可以改进的决策</strong>
        <p>AI会分析逐街行动、推测对手范围，并给出更优行动线。结果用于牌后学习，不等同于严格GTO求解。</p>
      </div>
      <n-button type="primary" :loading="submitting" @click="startReview">
        <template #icon><Sparkles :size="17" /></template>
        开始 AI 复盘
      </n-button>
    </div>

    <div v-else-if="isProcessing" class="review-state processing-state" aria-live="polite">
      <span class="status-mark"><BrainCircuit :size="24" /></span>
      <strong>{{ analysis.status === 'pending' ? '复盘任务已排队' : '正在分析这手牌' }}</strong>
      <p>可以离开当前页面，分析结果会自动保存。通常需要几十秒。</p>
      <span class="model-label">{{ analysis.model }}</span>
    </div>

    <div v-else-if="analysis.status === 'failed'" class="review-state error-state">
      <CircleAlert :size="27" />
      <strong>这次复盘没有完成</strong>
      <p>{{ analysis.error || 'AI服务暂时不可用，请稍后重试。' }}</p>
      <n-button type="primary" :loading="submitting" @click="reanalyze">重新尝试</n-button>
    </div>

    <div v-else-if="report" class="review-report">
      <section class="report-overview">
        <div class="score-block">
          <span>综合评分</span>
          <strong>{{ Math.round(report.overallScore) }}</strong>
          <small>/ 100</small>
        </div>
        <div class="summary-block">
          <div class="summary-meta">
            <n-tag size="small" :type="confidenceType" :bordered="false">
              {{ confidenceLabel }}置信度
            </n-tag>
            <span v-if="analysis.durationMs">耗时 {{ formatDuration(analysis.durationMs) }}</span>
          </div>
          <p>{{ report.summary }}</p>
        </div>
      </section>

      <section class="report-section">
        <div class="section-title">
          <Route :size="17" />
          <h3>逐街复盘</h3>
        </div>
        <div class="street-list">
          <article v-for="street in report.streetReviews" :key="street.street" class="street-card">
            <header>
              <strong>{{ streetLabels[street.street] }}</strong>
              <span>{{ street.assessment }}</span>
            </header>
            <dl>
              <div>
                <dt>对手范围推测</dt>
                <dd>{{ street.rangeEstimate }}</dd>
              </div>
              <div class="recommendation-row">
                <dt>推荐决策</dt>
                <dd>
                  <b>{{ street.recommendedAction }}</b>
                  <span v-if="street.betSizing">{{ street.betSizing }}</span>
                </dd>
              </div>
              <div>
                <dt>分析理由</dt>
                <dd>{{ street.reasoning }}</dd>
              </div>
              <div v-if="street.alternatives.length">
                <dt>备选方案</dt>
                <dd>{{ street.alternatives.join('；') }}</dd>
              </div>
            </dl>
          </article>
        </div>
      </section>

      <div class="report-columns">
        <section v-if="report.keyMistakes.length" class="insight-panel danger-panel">
          <div class="section-title"><CircleAlert :size="17" /><h3>关键错误</h3></div>
          <ul><li v-for="item in report.keyMistakes" :key="item">{{ item }}</li></ul>
        </section>
        <section v-if="report.recommendedLine.length" class="insight-panel success-panel">
          <div class="section-title"><TrendingUp :size="17" /><h3>更优行动线</h3></div>
          <ol><li v-for="item in report.recommendedLine" :key="item">{{ item }}</li></ol>
        </section>
      </div>

      <section v-if="report.uncertainties.length" class="uncertainty-panel">
        <div class="section-title"><Info :size="16" /><h3>信息限制</h3></div>
        <ul><li v-for="item in report.uncertainties" :key="item">{{ item }}</li></ul>
      </section>

      <footer class="report-footer">
        <span>{{ analysis.provider }} · {{ analysis.model }}</span>
        <n-popconfirm @positive-click="() => removeReview()">
          <template #trigger>
            <n-button size="tiny" quaternary type="error">
              <template #icon><Trash2 :size="14" /></template>
              删除报告
            </n-button>
          </template>
          确定删除这份AI复盘报告？
        </n-popconfirm>
      </footer>
    </div>
  </n-card>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { BrainCircuit, CircleAlert, Copy, Info, RefreshCw, Route, Sparkles, Trash2, TrendingUp } from 'lucide-vue-next'
import { NButton, NCard, NPopconfirm, NTag, useMessage } from 'naive-ui'
import {
  deleteHandAiAnalysis,
  fetchHandAiAnalysis,
  startHandAiAnalysis,
  type HandAiAnalysis,
} from '../../api/handRecord'

const props = defineProps<{ handRecordId: string }>()
const message = useMessage()
const analysis = ref<HandAiAnalysis | null>(null)
const initialLoading = ref(true)
const submitting = ref(false)
let pollTimer: number | null = null

const report = computed(() => analysis.value?.result || null)
const isProcessing = computed(() => analysis.value?.status === 'pending' || analysis.value?.status === 'running')
const streetLabels = { preflop: '翻前', flop: '翻牌', turn: '转牌', river: '河牌' }
const confidenceLabel = computed(() => ({ low: '低', medium: '中', high: '高' })[report.value?.confidence || 'low'])
const confidenceType = computed(() => ({ low: 'warning', medium: 'info', high: 'success' } as const)[report.value?.confidence || 'low'])

function stopPolling() {
  if (pollTimer !== null) window.clearTimeout(pollTimer)
  pollTimer = null
}

function schedulePoll() {
  stopPolling()
  if (!isProcessing.value) return
  pollTimer = window.setTimeout(async () => {
    try {
      analysis.value = await fetchHandAiAnalysis(props.handRecordId)
    } catch {
      // 临时网络错误不终止后台任务，下一轮继续读取。
    }
    schedulePoll()
  }, 2000)
}

async function loadAnalysis() {
  try {
    analysis.value = await fetchHandAiAnalysis(props.handRecordId)
    schedulePoll()
  } catch (error: any) {
    message.error(error.response?.data?.error || '读取AI复盘失败')
  } finally {
    initialLoading.value = false
  }
}

async function startReview() {
  submitting.value = true
  try {
    analysis.value = await startHandAiAnalysis(props.handRecordId)
    schedulePoll()
  } catch (error: any) {
    message.error(error.response?.data?.error || '创建AI复盘失败')
  } finally {
    submitting.value = false
  }
}

async function removeReview(showMessage = true) {
  stopPolling()
  try {
    await deleteHandAiAnalysis(props.handRecordId)
    analysis.value = null
    if (showMessage) message.success('AI复盘已删除')
  } catch (error: any) {
    message.error(error.response?.data?.error || '删除AI复盘失败')
    throw error
  }
}

async function reanalyze() {
  submitting.value = true
  try {
    if (analysis.value) {
      stopPolling()
      await deleteHandAiAnalysis(props.handRecordId)
      analysis.value = null
    }
    analysis.value = await startHandAiAnalysis(props.handRecordId)
    schedulePoll()
  } catch (error: any) {
    message.error(error.response?.data?.error || '重新创建AI复盘失败')
  } finally {
    submitting.value = false
  }
}

async function copyMarkdown() {
  if (!analysis.value?.markdown) return
  try {
    await navigator.clipboard.writeText(analysis.value.markdown)
    message.success('Markdown报告已复制')
  } catch {
    message.error('复制失败，请检查浏览器剪贴板权限')
  }
}

function formatDuration(durationMs: number) {
  return durationMs < 1000 ? `${durationMs}ms` : `${(durationMs / 1000).toFixed(1)}秒`
}

onMounted(loadAnalysis)
onBeforeUnmount(stopPolling)
</script>

<style scoped>
.ai-review-card {
  margin-bottom: 16px;
  border: 1px solid var(--color-border);
  background: var(--color-bg-card);
  box-shadow: var(--shadow-card);
}

.review-heading,
.section-title,
.header-actions,
.summary-meta,
.report-footer {
  display: flex;
  align-items: center;
}

.review-heading { gap: 10px; }
.review-icon {
  display: inline-flex;
  width: 34px;
  height: 34px;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--color-border-strong);
  border-radius: 9px;
  background: var(--color-bg);
  color: var(--color-primary);
}
.review-heading h2 { margin: 0; color: var(--color-text-primary); font-size: 15px; }
.review-heading p { margin: 3px 0 0; color: var(--color-text-muted); font-size: 11px; }
.header-actions { flex-wrap: wrap; justify-content: flex-end; gap: 6px; }

.review-state,
.review-empty {
  display: flex;
  min-height: 190px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--color-text-muted);
  text-align: center;
}
.review-state strong,
.review-empty strong { color: var(--color-text-primary); font-size: 14px; }
.review-state p,
.review-empty p { max-width: 520px; margin: 0; color: var(--color-text-muted); font-size: 12px; line-height: 1.65; }
.empty-copy { display: grid; justify-items: center; gap: 9px; }
.status-mark { color: var(--color-primary); }
.model-label { padding: 3px 8px; border-radius: 999px; background: var(--color-bg); font-size: 11px; }
.error-state { color: var(--color-danger); }

.report-overview {
  display: grid;
  grid-template-columns: 140px 1fr;
  gap: 16px;
  padding: 16px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-bg);
}
.score-block { display: flex; align-items: baseline; justify-content: center; border-right: 1px solid var(--color-border); }
.score-block span { align-self: center; margin-right: 9px; color: var(--color-text-muted); font-size: 11px; }
.score-block strong { color: var(--color-primary); font-size: 36px; line-height: 1; }
.score-block small { color: var(--color-text-muted); }
.summary-block { min-width: 0; }
.summary-meta { justify-content: space-between; gap: 8px; color: var(--color-text-muted); font-size: 11px; }
.summary-block p { margin: 10px 0 0; color: var(--color-text-secondary); font-size: 13px; line-height: 1.75; }

.report-section { margin-top: 18px; }
.section-title { gap: 7px; color: var(--color-text-secondary); }
.section-title h3 { margin: 0; font-size: 13px; }
.street-list { display: grid; gap: 10px; margin-top: 10px; }
.street-card { overflow: hidden; border: 1px solid var(--color-border); border-radius: 11px; background: var(--color-bg); }
.street-card header { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px; border-bottom: 1px solid var(--color-border); }
.street-card header strong { color: var(--color-primary); font-size: 13px; }
.street-card header span { color: var(--color-text-secondary); font-size: 12px; }
.street-card dl { display: grid; grid-template-columns: 1fr 1fr; margin: 0; }
.street-card dl > div { padding: 11px 12px; border-bottom: 1px solid var(--color-border); }
.street-card dl > div:nth-child(odd) { border-right: 1px solid var(--color-border); }
.street-card dl > div:nth-last-child(-n + 2) { border-bottom: 0; }
.street-card dt { margin-bottom: 5px; color: var(--color-text-muted); font-size: 10px; }
.street-card dd { margin: 0; color: var(--color-text-secondary); font-size: 12px; line-height: 1.65; }
.recommendation-row dd { display: flex; flex-wrap: wrap; gap: 7px; }
.recommendation-row b { color: var(--color-success); }
.recommendation-row span { color: var(--color-primary); }

.report-columns { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 16px; }
.insight-panel,
.uncertainty-panel { padding: 13px; border: 1px solid var(--color-border); border-radius: 11px; background: var(--color-bg); }
.insight-panel ul,
.insight-panel ol,
.uncertainty-panel ul { display: grid; gap: 7px; margin: 10px 0 0; padding-left: 20px; color: var(--color-text-secondary); font-size: 12px; line-height: 1.6; }
.danger-panel .section-title { color: var(--color-danger); }
.success-panel .section-title { color: var(--color-success); }
.uncertainty-panel { margin-top: 10px; }
.uncertainty-panel .section-title { color: var(--color-warning); }

.report-footer { justify-content: space-between; gap: 10px; margin-top: 15px; padding-top: 12px; border-top: 1px solid var(--color-border); color: var(--color-text-muted); font-size: 10px; }

@media (max-width: 640px) {
  .ai-review-card :deep(.n-card-header) {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .ai-review-card :deep(.n-card-header__extra) {
    width: 100%;
    margin-left: 0;
  }
  .header-actions { justify-content: flex-start; }
  .report-overview { grid-template-columns: 1fr; }
  .score-block { padding-bottom: 12px; border-right: 0; border-bottom: 1px solid var(--color-border); }
  .street-card dl,
  .report-columns { grid-template-columns: 1fr; }
  .street-card dl > div,
  .street-card dl > div:nth-child(odd) { border-right: 0; border-bottom: 1px solid var(--color-border); }
  .street-card dl > div:last-child { border-bottom: 0; }
}
</style>
