import { MediaItem, MediaStatus } from '@/types'

export type SortOrder = 'recent' | 'alpha'

function timestamp(value: string | undefined): number | null {
  if (typeof value !== 'string' || !value.trim()) return null
  const time = Date.parse(value)
  return Number.isNaN(time) ? null : time
}

function compareDatesDescending(a: number | null, b: number | null): number {
  if (a === null) return b === null ? 0 : 1
  if (b === null) return -1
  return b - a
}

export function sortItems(items: MediaItem[], sort: SortOrder): MediaItem[] {
  if (sort === 'alpha') return [...items].sort((a, b) => a.title.localeCompare(b.title, 'pt'))
  return [...items].sort((a, b) => {
    const createdA = timestamp(a.createdAt)
    const createdB = timestamp(b.createdAt)
    return compareDatesDescending(timestamp(a.updatedAt) ?? createdA, timestamp(b.updatedAt) ?? createdB)
      || compareDatesDescending(createdA, createdB)
      || a.title.localeCompare(b.title, 'pt')
      || a.id.localeCompare(b.id)
  })
}

export const STATUS_LABELS: Record<MediaStatus, string> = {
  watching:      'Assistindo',
  plan_to_watch: 'Quero Assistir',
  on_hold:       'Pausado',
  up_to_date:    'Em Dia',
  completed:     'Concluído',
}

const STATUS_ORDER: MediaStatus[] = ['watching', 'up_to_date', 'plan_to_watch', 'on_hold', 'completed']

export type SectionRow =
  | { type: 'header'; label: string; status: MediaStatus }
  | { type: 'cards'; items: MediaItem[]; key: string }

export function chunkItems(items: MediaItem[], numColumns: number, keyPrefix: string): SectionRow[] {
  const rows: SectionRow[] = []
  for (let i = 0; i < items.length; i += numColumns) {
    rows.push({ type: 'cards', items: items.slice(i, i + numColumns), key: `${keyPrefix}-${i}` })
  }
  return rows
}

export function buildSectionRows(items: MediaItem[], numColumns: number, sort: SortOrder = 'recent'): SectionRow[] {
  const rows: SectionRow[] = []

  for (const status of STATUS_ORDER) {
    const group = sortItems(items.filter((i) => i.status === status), sort)
    if (group.length === 0) continue

    rows.push({ type: 'header', label: STATUS_LABELS[status], status })

    for (let i = 0; i < group.length; i += numColumns) {
      rows.push({ type: 'cards', items: group.slice(i, i + numColumns), key: `${status}-${i}` })
    }
  }

  return rows
}
