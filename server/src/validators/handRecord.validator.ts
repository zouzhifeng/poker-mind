import { z } from 'zod'

const opponentSchema = z.object({
  street: z.enum(['preflop', 'flop', 'turn', 'river']),
  action: z.string().min(1),
  betSize: z.string().optional(),
  order: z.number().int().min(1).optional(),
  participantId: z.string().min(1).optional(),
})

const participantSchema = z.object({
  id: z.string().min(1),
  playerId: z.string().uuid().nullable().optional(),
  label: z.string().min(1).max(50),
  position: z.enum(['UTG', 'UTG+1', 'MP', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB']),
  stack: z.string().max(20).optional(),
  holeCards: z.string().max(10).optional(),
  order: z.number().int().min(1).optional(),
})

const streetSchema = z.object({
  street: z.enum(['preflop', 'flop', 'turn', 'river']),
  action: z.string().min(1),
  betSize: z.string().optional(),
  order: z.number().int().min(1).optional(),
})

export const handRecordSchema = z.object({
  hand: z.string().min(2).max(10),
  playerId: z.string().uuid().nullable().optional(),
  position: z.enum(['UTG', 'UTG+1', 'MP', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB']),
  tableSize: z.union([z.literal(6), z.literal(9)]).optional(),
  smallBlind: z.string().min(1).optional(),
  bigBlind: z.string().min(1).optional(),
  hasAnte: z.boolean().optional(),
  ante: z.string().optional(),
  heroStack: z.string().max(20).optional(),
  flop: z.string().optional(),
  turn: z.string().optional(),
  river: z.string().optional(),
  result: z.string().optional(),
  potSize: z.string().optional(),
  note: z.string().optional(),
  streets: z.array(streetSchema).optional(),
  opponents: z.array(opponentSchema).optional(),
  participants: z.array(participantSchema).max(3).optional(),
})

export const createHandRecordSchema = handRecordSchema
export const updateHandRecordSchema = handRecordSchema
