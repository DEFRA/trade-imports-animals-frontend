export const hasLogValue = (value) =>
  value != null && value !== '' && !(Array.isArray(value) && value.length === 0)

const valueText = (value) => {
  if (Array.isArray(value)) {
    return value.map(valueText).join(',')
  }
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

export const namedValuesText = (values = {}) => {
  const named = Object.entries(values)
    .filter(([, value]) => hasLogValue(value))
    .map(([name, value]) => `${name} ${valueText(value)}`)
  return named.length === 0 ? undefined : named.join(', ')
}
