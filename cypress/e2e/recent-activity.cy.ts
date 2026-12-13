import fixture from '../fixtures/series-with-specials.json'

const seriesKey = '@cinelist:series'
const moviesKey = '@cinelist:movies'
const older = { ...fixture.localItem, title: 'Série Antiga', createdAt: '2020-01-01T00:00:00Z', updatedAt: '2020-01-01T00:00:00Z' }
const newer = { ...older, id: 'serie-nova', tmdbId: 999004, title: 'Série Nova', createdAt: '2022-01-01T00:00:00Z', updatedAt: '2022-01-01T00:00:00Z' }
const oldMovie = { ...older, id: 'filme-antigo', tmdbId: 999005, mediaType: 'movie', title: 'Filme Antigo', status: 'plan_to_watch' }
const newMovie = { ...newer, id: 'filme-novo', tmdbId: 999006, mediaType: 'movie', title: 'Filme Novo', status: 'plan_to_watch' }

function expectOrder(first: string, second: string) {
  cy.contains(first, { timeout: 10000 }).should('exist')
  cy.contains(second).should('exist')
  cy.contains(first).then(($first) => {
    cy.contains(second).then(($second) => {
      const firstElement = $first![0] as HTMLElement
      const secondElement = $second![0] as HTMLElement
      expect(firstElement.compareDocumentPosition(secondElement) & Node.DOCUMENT_POSITION_FOLLOWING).to.not.equal(0)
    })
  })
}

describe('Recentes por atividade', () => {
  beforeEach(() => {
    cy.clock(Date.UTC(2025, 0, 1), ['Date'])
    cy.intercept({ method: 'GET', hostname: 'api.themoviedb.org', pathname: `/3/tv/${older.tmdbId}` }, { body: fixture.tmdbDetail }).as('tvDetail')
    cy.intercept({ method: 'GET', hostname: 'api.themoviedb.org', pathname: `/3/tv/${older.tmdbId}/season/1` }, { body: { season_number: 1, episodes: [{ id: 101, episode_number: 1, name: 'Piloto', overview: '', air_date: null, vote_average: 0, still_path: null }] } }).as('season')
    cy.intercept({ method: 'GET', hostname: 'api.themoviedb.org', pathname: `/3/movie/${oldMovie.tmdbId}` }, { body: { id: oldMovie.tmdbId, title: oldMovie.title, overview: '', genres: [], credits: { cast: [], crew: [] } } }).as('movieDetail')
    cy.visit('/', { onBeforeLoad(win) {
      win.localStorage.setItem(seriesKey, JSON.stringify([older, newer]))
      win.localStorage.setItem(moviesKey, JSON.stringify([oldMovie, newMovie]))
      win.localStorage.setItem('@cinelist:onboarding_done', '1')
    } })
  })

  it('sobe série antiga após marcar episódio e mantém ordem ao recarregar', () => {
    cy.visit('/series')
    expectOrder(newer.title, older.title)
    cy.contains(older.title).click()
    cy.wait('@tvDetail')
    cy.contains('Temporada 1').click()
    cy.wait('@season')
    cy.get('[data-testid="episode-check-1"]').click()
    cy.window().should((win) => {
      const items = JSON.parse(win.localStorage.getItem(seriesKey) || '[]')
      const saved = items.find((item: typeof older) => item.id === older.id)
      expect(saved.watchedEpisodes).to.include('1-1')
      expect(saved.status).to.equal('watching')
      expect(items.find((item: typeof newer) => item.id === newer.id).status).to.equal('watching')
      expect(saved.createdAt).to.equal(older.createdAt)
      expect(saved.updatedAt).to.equal('2025-01-01T00:00:00.000Z')
    })
    cy.visit('/series')
    expectOrder(older.title, newer.title)
    cy.reload()
    expectOrder(older.title, newer.title)
  })

  it('sobe filme antigo ao salvar o mesmo status e mantém ordem ao recarregar', () => {
    cy.visit('/movies')
    expectOrder(newMovie.title, oldMovie.title)
    cy.visit(`/detail/${oldMovie.id}?mediaType=movie`)
    cy.wait('@movieDetail')
    cy.contains('Alterar').click()
    cy.get('[data-testid="status-option-plan_to_watch"]:visible').click()
    cy.window().should((win) => {
      const items = JSON.parse(win.localStorage.getItem(moviesKey) || '[]')
      const saved = items.find((item: typeof oldMovie) => item.id === oldMovie.id)
      expect(saved.status).to.equal('plan_to_watch')
      expect(items.find((item: typeof newMovie) => item.id === newMovie.id).status).to.equal('plan_to_watch')
      expect(saved.createdAt).to.equal(oldMovie.createdAt)
      expect(saved.updatedAt).to.equal('2025-01-01T00:00:00.000Z')
    })
    cy.visit('/movies')
    expectOrder(oldMovie.title, newMovie.title)
    cy.reload()
    expectOrder(oldMovie.title, newMovie.title)
  })

  it('ordena filme marcado como assistido dentro do grupo finalizado', () => {
    const completedMovie = { ...newMovie, status: 'completed' }
    cy.window().then((win) => {
      win.localStorage.setItem(moviesKey, JSON.stringify([oldMovie, completedMovie]))
    })
    cy.visit(`/detail/${oldMovie.id}?mediaType=movie`)
    cy.wait('@movieDetail')
    cy.contains('Alterar').click()
    cy.get('[data-testid="status-option-completed"]:visible').click()
    cy.window().should((win) => {
      const items = JSON.parse(win.localStorage.getItem(moviesKey) || '[]')
      const saved = items.find((item: typeof oldMovie) => item.id === oldMovie.id)
      expect(saved.status).to.equal('completed')
      expect(items.find((item: typeof completedMovie) => item.id === completedMovie.id).status).to.equal('completed')
      expect(saved.createdAt).to.equal(oldMovie.createdAt)
      expect(saved.updatedAt).to.equal('2025-01-01T00:00:00.000Z')
    })
    cy.visit('/movies')
    expectOrder(oldMovie.title, completedMovie.title)
    cy.reload()
    expectOrder(oldMovie.title, completedMovie.title)
  })
})
