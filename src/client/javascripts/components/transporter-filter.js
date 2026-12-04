import { escapeAndBoldMatches } from '../../common/helpers/bold-matches.js'
import { FIRST_PAGE } from '../../common/helpers/first-page.js'

const RESULTS_SELECTOR = '[data-transporter-results]'

const wordsTargetOf = (cell) => cell.querySelector('.govuk-tag') ?? cell

const boldMatchesIn = (results, term) => {
  for (const cell of results.querySelectorAll('[data-search-words]')) {
    const target = wordsTargetOf(cell)
    target.innerHTML = escapeAndBoldMatches(target.textContent, term)
  }
}

const isPlainLeftClick = (event) =>
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey

class TransporterFilter {
  static moduleName = 'app-transporter-filter'

  constructor($module, config = {}) {
    const searchBox = $module.querySelector('input[name="search"]')
    const searchButton = $module.querySelector(
      'button[name="action"][value="search"]'
    )
    const liveRegion = $module.querySelector('[data-transporter-shown]')
    if (
      !searchBox ||
      !searchButton ||
      !liveRegion ||
      !$module.querySelector(RESULTS_SELECTOR)
    ) {
      return
    }

    this.$module = $module
    this.searchBox = searchBox
    this.liveRegion = liveRegion
    this.requestCount = 0
    this.abortInFlightRequest = null
    this.typingPause = null
    this.navigate = config.navigate ?? ((url) => window.location.assign(url))

    if (searchBox.value) {
      boldMatchesIn(this.results(), searchBox.value)
    }
    this.listenToTyping()
    this.listenToSearchButton(searchButton)
    this.listenToPagingLinks()
  }

  results() {
    return this.$module.querySelector(RESULTS_SELECTOR)
  }

  chosenTransporterId() {
    const results = this.results()
    return (
      results.querySelector('input[type="radio"]:checked')?.value ??
      results.querySelector('input[name="selected"]')?.value
    )
  }

  carryChoice(url) {
    const choice = this.chosenTransporterId()
    if (choice) {
      url.searchParams.set('selected', choice)
    } else {
      url.searchParams.delete('selected')
    }
    return url
  }

  urlForSearch() {
    const url = new URL(window.location.href)
    url.searchParams.set('page', String(FIRST_PAGE))
    if (this.searchBox.value) {
      url.searchParams.set('search', this.searchBox.value)
    } else {
      url.searchParams.delete('search')
    }
    return this.carryChoice(url)
  }

  swapInResults(next, term, { focusResults }) {
    this.results().replaceWith(next)
    boldMatchesIn(next, term)
    this.liveRegion.textContent = next.dataset.announcement
    if (focusResults) {
      next.focus()
    }
  }

  async fetchResults(url) {
    this.abortInFlightRequest?.abort()
    this.abortInFlightRequest = new AbortController()
    const response = await fetch(url, {
      headers: { Accept: 'text/html' },
      credentials: 'same-origin',
      signal: this.abortInFlightRequest.signal
    })
    if (!response.ok) {
      throw new Error(`The transporter list answered ${response.status}`)
    }
    const page = new window.DOMParser().parseFromString(
      await response.text(),
      'text/html'
    )
    const next = page.querySelector(RESULTS_SELECTOR)
    if (!next) {
      throw new Error('The transporter list answered without results')
    }
    return next
  }

  async showResultsAt(url, { focusResults = false } = {}) {
    this.requestCount += 1
    const thisRequest = this.requestCount
    try {
      const next = await this.fetchResults(url)
      if (thisRequest === this.requestCount) {
        this.swapInResults(next, url.searchParams.get('search') ?? '', {
          focusResults
        })
      }
    } catch (error) {
      const supersededOrAborted =
        error.name === 'AbortError' || thisRequest !== this.requestCount
      if (!supersededOrAborted) {
        this.navigate(url)
      }
    }
  }

  listenToTyping() {
    const typingPauseMs = 200
    this.searchBox.addEventListener('input', () => {
      clearTimeout(this.typingPause)
      this.typingPause = setTimeout(async () => {
        await this.showResultsAt(this.urlForSearch())
      }, typingPauseMs)
    })
  }

  listenToSearchButton(searchButton) {
    searchButton.addEventListener('click', async (event) => {
      event.preventDefault()
      clearTimeout(this.typingPause)
      await this.showResultsAt(this.urlForSearch())
    })
  }

  listenToPagingLinks() {
    this.$module.addEventListener('click', async (event) => {
      const link = event.target.closest('.govuk-pagination a')
      if (!link || !isPlainLeftClick(event)) {
        return
      }
      event.preventDefault()
      const pageUrl = this.carryChoice(new URL(link.href, window.location.href))
      await this.showResultsAt(pageUrl, { focusResults: true })
    })
  }
}

export default TransporterFilter
