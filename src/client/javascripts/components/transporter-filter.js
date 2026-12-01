import { escapeAndBoldMatches } from '../../common/helpers/bold-matches.js'

const TYPING_PAUSE_MS = 200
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

  constructor($module) {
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

    const results = () => $module.querySelector(RESULTS_SELECTOR)
    let latestRequest = 0
    let inFlight = null
    let typingPause = null

    const choiceOnScreen = () =>
      results().querySelector('input[type="radio"]:checked')?.value ??
      results().querySelector('input[name="selected"]')?.value

    const carryChoice = (url) => {
      const choice = choiceOnScreen()
      if (choice) {
        url.searchParams.set('selected', choice)
      } else {
        url.searchParams.delete('selected')
      }
      return url
    }

    const urlForSearch = () => {
      const url = new URL(window.location.href)
      url.searchParams.delete('page')
      if (searchBox.value) {
        url.searchParams.set('search', searchBox.value)
      } else {
        url.searchParams.delete('search')
      }
      return carryChoice(url)
    }

    const swapInResults = (next, term, { focusResults }) => {
      results().replaceWith(next)
      boldMatchesIn(next, term)
      liveRegion.textContent = next.dataset.announcement
      if (focusResults) {
        next.focus()
      }
    }

    const showResultsAt = async (url, { focusResults = false } = {}) => {
      latestRequest += 1
      const thisRequest = latestRequest
      inFlight?.abort()
      inFlight = new AbortController()
      try {
        const response = await fetch(url, {
          headers: { Accept: 'text/html' },
          credentials: 'same-origin',
          signal: inFlight.signal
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
        if (thisRequest === latestRequest) {
          swapInResults(next, url.searchParams.get('search') ?? '', {
            focusResults
          })
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          window.location.assign(url)
        }
      }
    }

    if (searchBox.value) {
      boldMatchesIn(results(), searchBox.value)
    }

    searchBox.addEventListener('input', () => {
      clearTimeout(typingPause)
      typingPause = setTimeout(
        () => showResultsAt(urlForSearch()),
        TYPING_PAUSE_MS
      )
    })

    searchButton.addEventListener('click', (event) => {
      event.preventDefault()
      clearTimeout(typingPause)
      showResultsAt(urlForSearch())
    })

    $module.addEventListener('click', (event) => {
      const link = event.target.closest('.govuk-pagination a')
      if (!link || !isPlainLeftClick(event)) {
        return
      }
      event.preventDefault()
      showResultsAt(carryChoice(new URL(link.href, window.location.href)), {
        focusResults: true
      })
    })
  }
}

export default TransporterFilter
