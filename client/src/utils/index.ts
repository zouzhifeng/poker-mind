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
    TAG: '#6BA5F7',
    LAG: '#F87171',
    ROCK: '#9CA3AF',
    CALLING_STATION: '#FBBF24',
    MANIAC: '#A78BFA',
    REGULAR: '#34D399',
  }
  return style ? map[style] || '#8B8B9B' : '#8B8B9B'
}
