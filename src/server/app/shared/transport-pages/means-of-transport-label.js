/**
 * The label for a stored means of transport code.
 * @param {Record<string, string>} meansLabels - the set's labels, keyed by means of transport code.
 * @param {string} [code] - a stored means of transport code.
 * @returns {string} the label, or an empty string when the code has none.
 */
export const meansOfTransportLabel = (meansLabels, code) =>
  meansLabels[code] ?? ''
