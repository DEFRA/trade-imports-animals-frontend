export const speciesLabel = (line) => {
  if (!line.speciesLatinName) {
    return ''
  }
  return line.speciesCommonName
    ? `${line.speciesLatinName} (${line.speciesCommonName})`
    : line.speciesLatinName
}

export const speciesSentenceName = (line) =>
  (line.speciesLatinName ?? '').toLowerCase()

export const speciesDisplayName = (line) => {
  const name = speciesSentenceName(line)
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`
}
