export const copy = {
  search: {
    title: 'What are you importing?',
    inset:
      'You must submit a separate notification for every single health certificate. You must also submit a notification for goods that do not need an health certificate.',
    searchLabel: 'Search for a commodity',
    searchHint:
      'You can search for semen, ova or embryos, or by common name (for example, cattle), Latin name (Bos taurus) or commodity code (05119985).',
    searchButton: 'Search',
    noResults: 'No results found',
    resultsAvailable: (count) =>
      `${count} result${count === 1 ? '' : 's'} available`,
    selected: {
      heading: (count) => `${count} selected`,
      clearAll: 'Clear all',
      remove: (species, commodity) => `Remove ${species} from ${commodity}`
    },
    addSelection: 'Add selection',
    help: {
      summary: 'Help with commodity codes',
      reference:
        'Commodity codes are internationally recognised reference numbers.',
      describes:
        'A commodity code describes a specific product when importing or exporting goods.',
      lookupPrefix: 'You can look up commodity codes using the',
      lookupLink: 'Trade Tariff tool',
      lookupNewTab: '(opens in a new tab)',
      lookupHref: 'https://www.gov.uk/trade-tariff'
    },
    errors: {
      selectCommodity: 'Select a commodity'
    }
  }
}
