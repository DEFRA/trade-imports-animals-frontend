const isNamed = (value) =>
  value != null && value !== '' && !(Array.isArray(value) && value.length === 0)

const valueText = (value) => {
  if (Array.isArray(value)) {
    return value.map(valueText).join(',')
  }
  return typeof value === 'object' ? JSON.stringify(value) : String(value)
}

export const messageNaming = (message, values = {}) => {
  const named = Object.entries(values)
    .filter(([, value]) => isNamed(value))
    .map(([name, value]) => `${name} ${valueText(value)}`)
  return named.length === 0 ? message : `${message} for ${named.join(', ')}`
}
