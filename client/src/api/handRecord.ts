import apiClient from './client'

export interface HandStreet {
  id: string
  street: 'preflop' | 'flop' | 'turn' | 'river'
  action: string
  betSize: string | null
  order: number
}

export interface HandOpponent {
  id: string
  street: string
  action: string
  betSize: string | null
  order: number
  participantId: string | null
}

export interface HandParticipant {
  id: string
  playerId: string | null
  label: string
  position: string
  stack: string | null
  holeCards: string | null
  order: number
  player?: { id: string; name: string } | null
}

export interface HandRecord {
  id: string
  userId: string
  playerId: string | null
  player: { id: string; name: string } | null
  hand: string
  position: string
  tableSize: 6 | 9
  smallBlind: string
  bigBlind: string
  hasAnte: boolean
  ante: string | null
  heroStack: string | null
  flop: string | null
  turn: string | null
  river: string | null
  result: string | null
  potSize: string | null
  note: string | null
  createdAt: string
  streets: HandStreet[]
  opponents: HandOpponent[]
  participants: HandParticipant[]
}

export interface HandRecordListResponse {
  items: HandRecord[]
  total: number
}

export type AiAnalysisStatus = 'pending' | 'running' | 'completed' | 'failed'
export type AiConfidence = 'low' | 'medium' | 'high'

export interface AiStreetReview {
  street: 'preflop' | 'flop' | 'turn' | 'river'
  assessment: string
  rangeEstimate: string
  recommendedAction: string
  betSizing: string | null
  reasoning: string
  alternatives: string[]
}

export interface AiHandReport {
  summary: string
  overallScore: number
  confidence: AiConfidence
  streetReviews: AiStreetReview[]
  keyMistakes: string[]
  recommendedLine: string[]
  uncertainties: string[]
}

export interface HandAiAnalysis {
  id: string
  handRecordId: string
  status: AiAnalysisStatus
  provider: string
  model: string
  promptVersion: string
  result: AiHandReport | null
  markdown: string | null
  error: string | null
  durationMs: number | null
  inputTokens: number | null
  outputTokens: number | null
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

export interface CreateHandRecordData {
  hand: string
  playerId?: string | null
  position: string
  tableSize?: 6 | 9
  smallBlind?: string
  bigBlind?: string
  hasAnte?: boolean
  ante?: string
  heroStack?: string
  flop?: string
  turn?: string
  river?: string
  result?: string
  potSize?: string
  note?: string
  streets?: { street: string; action: string; betSize?: string; order?: number }[]
  opponents?: { street: string; action: string; betSize?: string; order?: number; participantId?: string }[]
  participants?: { id: string; playerId?: string | null; label: string; position: string; stack?: string; holeCards?: string; order?: number }[]
}

export type UpdateHandRecordData = CreateHandRecordData

export async function fetchHandRecords(page = 1, pageSize = 20, playerId?: string): Promise<HandRecordListResponse> {
  const { data } = await apiClient.get('/hand-records', { params: { page, pageSize, playerId } })
  return data
}

export async function fetchHandRecord(id: string): Promise<HandRecord> {
  const { data } = await apiClient.get(`/hand-records/${id}`)
  return data
}

export async function createHandRecord(body: CreateHandRecordData): Promise<HandRecord> {
  const { data } = await apiClient.post('/hand-records', body)
  return data
}

export async function updateHandRecord(id: string, body: UpdateHandRecordData): Promise<HandRecord> {
  const { data } = await apiClient.put(`/hand-records/${id}`, body)
  return data
}

export async function deleteHandRecord(id: string): Promise<void> {
  await apiClient.delete(`/hand-records/${id}`)
}

export async function fetchHandAiAnalysis(id: string): Promise<HandAiAnalysis | null> {
  try {
    const { data } = await apiClient.get(`/hand-records/${id}/ai-analysis`)
    return data
  } catch (error: any) {
    if (error.response?.status === 404) return null
    throw error
  }
}

export async function startHandAiAnalysis(id: string): Promise<HandAiAnalysis> {
  const { data } = await apiClient.post(`/hand-records/${id}/ai-analysis`)
  return data
}

export async function deleteHandAiAnalysis(id: string): Promise<void> {
  await apiClient.delete(`/hand-records/${id}/ai-analysis`)
}
