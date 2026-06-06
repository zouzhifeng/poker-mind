export function getAvatarText(name: string): string {
  if (!name) return '?'
  return name.charAt(0).toUpperCase()
}

export function getStyleLabel(style: string | null): string {
  const map: Record<string, string> = {
    TAG: '紧凶 (TAG)',
    LAG: '松凶 (LAG)',
    ROCK: '岩石',
    CALLING_STATION: '跟注站',
    MANIAC: '疯狂型',
    REGULAR: '常规',
  }
  return style ? map[style] || style : '未知'
}

export function getStyleColor(style: string | null): string {
  const map: Record<string, string> = {
    TAG: '#3B82F6',
    LAG: '#EF4444',
    ROCK: '#6B7280',
    CALLING_STATION: '#F59E0B',
    MANIAC: '#8B5CF6',
    REGULAR: '#10B981',
  }
  return style ? map[style] || '#71717A' : '#71717A'
}
