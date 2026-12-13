import { describe, expect, it } from 'vitest'
import type { MediaItem } from '../types'
import { buildSectionRows, sortItems } from './groupByStatus'

function item(id: string, overrides: Partial<MediaItem> = {}): MediaItem {
  return { id, tmdbId: 1, mediaType: 'tv', title: id, posterPath: null, backdropPath: null,
    overview: '', releaseDate: '', voteAverage: 0, status: 'watching', rating: null, notes: null,
    createdAt: '2020-01-01T00:00:00Z', updatedAt: '2020-01-01T00:00:00Z', ...overrides }
}
const ids = (items: MediaItem[]) => items.map((value) => value.id)

describe('sortItems', () => {
  it('prioriza atividade recente sobre cadastro recente', () => {
    const older = item('Chris', { title: 'Todo Mundo Odeia o Chris', updatedAt: '2024-01-01' })
    const newer = item('nova', { title: 'Série Nova', createdAt: '2022-01-01', updatedAt: '2022-01-01' })
    expect(ids(sortItems([newer, older], 'recent'))).toEqual(['Chris', 'nova'])
  })
  it('ordena três atividades em ordem decrescente', () => {
    expect(ids(sortItems([item('a'), item('b', { updatedAt: '2023-01-01' }), item('c', { updatedAt: '2021-01-01' })], 'recent'))).toEqual(['b', 'c', 'a'])
  })
  it('usa cadastro válido quando atualização está ausente, vazia ou inválida', () => {
    const values = [undefined, '', 'inválida'].map((date, index) => item(String(index), { updatedAt: date as string, createdAt: `202${index}-01-01` }))
    expect(ids(sortItems(values, 'recent'))).toEqual(['2', '1', '0'])
  })
  it('aceita atualização válida com cadastro inválido e põe datas inválidas por último', () => {
    const values = [item('inválido', { createdAt: '', updatedAt: 'erro' }), item('antes', { createdAt: '', updatedAt: '1960-01-01' }), item('zero', { createdAt: 'erro', updatedAt: '1970-01-01T00:00:00Z' })]
    expect(ids(sortItems(values, 'recent'))).toEqual(['zero', 'antes', 'inválido'])
  })
  it('desempata por cadastro, título e identificador', () => {
    const values = [item('b', { title: 'Árvore' }), item('a', { title: 'Árvore' }), item('c', { title: 'Banana' }), item('d', { createdAt: '2021-01-01' })]
    expect(ids(sortItems(values, 'recent'))).toEqual(['d', 'a', 'b', 'c'])
  })
  it('desempata datas inválidas sem produzir NaN', () => {
    const values = [item('b', { title: 'Igual', createdAt: '', updatedAt: '' }), item('a', { title: 'Igual', createdAt: 'inválida', updatedAt: 'inválida' })]
    expect(ids(sortItems(values, 'recent'))).toEqual(['a', 'b'])
  })
  it('preserva ordenação alfabética portuguesa e imutabilidade', () => {
    const values = [item('b', { title: 'Zebra', mediaType: 'movie' }), item('a', { title: 'Árvore' })]
    const before = JSON.stringify(values)
    expect(ids(sortItems(values, 'alpha'))).toEqual(['a', 'b'])
    sortItems(values, 'recent')
    expect(JSON.stringify(values)).toBe(before)
    expect(sortItems([], 'recent')).toEqual([])
    expect(sortItems([values[0]], 'recent')).toEqual([values[0]])
  })
})

describe('buildSectionRows', () => {
  it('mantém ordem de status e ordena dentro de cada grupo', () => {
    const values = [item('concluído', { status: 'completed' }), item('antigo'), item('novo', { updatedAt: '2024-01-01' }), item('pausado', { status: 'on_hold' }), item('dia', { status: 'up_to_date' }), item('quero', { status: 'plan_to_watch' })]
    const rows = buildSectionRows(values, 2)
    expect(rows.filter((row) => row.type === 'header').map((row) => row.status)).toEqual(['watching', 'up_to_date', 'plan_to_watch', 'on_hold', 'completed'])
    expect(rows[1].type === 'cards' && ids(rows[1].items)).toEqual(['novo', 'antigo'])
    expect(buildSectionRows(values.filter((value) => value.status === 'watching'), 2).filter((row) => row.type === 'header')).toHaveLength(1)
  })
})
