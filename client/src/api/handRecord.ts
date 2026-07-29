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
