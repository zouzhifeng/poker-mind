import assert from 'node:assert/strict'
import test from 'node:test'
import { analyzeHandRange, parseCardInput } from './handRangeAnalyzer'

test('A♥K♥ 在 K♠3♠4♣ 翻牌面对 31 组更强手牌', () => {
  const result = analyzeHandRange(['Ah', 'Kh'], ['Ks', '3s', '4c'])

  assert.equal(result.valid, true)
  assert.equal(result.totalCombos, 1081)
  assert.equal(result.strongerCount, 31)
  assert.equal(result.tieCount, 6)
  assert.equal(result.weakerCount, 1044)

  const groupCounts = Object.fromEntries(
    result.strongerGroups.map((group) => [group.handClass, group.count]),
  )
  assert.deepEqual(groupCounts, {
    KK: 1,
    '44': 3,
    '33': 3,
    K4: 6,
    K3: 6,
    '43': 9,
    AA: 3,
  })
})

test('输入支持 10、Unicode 花色、空格和大小写', () => {
  assert.deepEqual(parseCardInput('10♥ aS', 2), {
    cards: ['Th', 'As'],
    normalized: 'ThAs',
    error: null,
  })
  assert.deepEqual(parseCardInput('kS 3S 4C', 5), {
    cards: ['Ks', '3s', '4c'],
    normalized: 'Ks3s4c',
    error: null,
  })
})

test('拒绝重复牌和跨区域重复牌', () => {
  assert.match(parseCardInput('AhAh', 2).error || '', /重复/)
  const result = analyzeHandRange(['Ah', 'Kh'], ['Ks', 'Ah', '4c'])
  assert.equal(result.valid, false)
  assert.match(result.error || '', /重复/)
})

test('转牌和河牌会减少未知对手组合总数', () => {
  const flop = analyzeHandRange(['Ah', 'Kh'], ['Ks', '3s', '4c'])
  const turn = analyzeHandRange(['Ah', 'Kh'], ['Ks', '3s', '4c', '2d'])
  const river = analyzeHandRange(['Ah', 'Kh'], ['Ks', '3s', '4c', '2d', '9h'])

  assert.equal(flop.totalCombos, 1081)
  assert.equal(turn.totalCombos, 1035)
  assert.equal(river.totalCombos, 990)
})

test('听牌分类允许重叠，但去重总数不重复相加', () => {
  const result = analyzeHandRange(['Ah', 'Kh'], ['Ks', '3s', '4c'])
  const classifiedCount = result.drawGroups.reduce((sum, group) => sum + group.count, 0)

  assert.ok(result.drawGroups.some((group) => group.id === 'flush'))
  assert.ok(result.drawGroups.some((group) => group.id === 'open-ended'))
  assert.ok(result.drawGroups.some((group) => group.id === 'gutshot'))
  assert.ok(result.uniqueThreatCount <= classifiedCount)
})
