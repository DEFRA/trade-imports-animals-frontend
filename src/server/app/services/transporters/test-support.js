import { WIRE_PRIVATE } from './wire-types.js'

export const privateAddress = {
  addressLine1: '12 Harbour Road',
  addressLine2: '',
  townOrCity: 'Aberdeen',
  county: 'Aberdeenshire',
  postcode: 'AB11 5DQ',
  country: 'United Kingdom'
}

export const commercialAddress = {
  addressLine1: '43 East Hague Extension',
  addressLine2: 'Delectus sitodio p. Laborum Odio tempor',
  addressLine3: 'Quasoccaecat ut ear, 30055',
  country: 'Switzerland'
}

export const haulierWire = (overrides = {}) => ({
  type: WIRE_PRIVATE,
  name: 'Jean Dupont',
  addressLine1: '10 Rue de la Ferme',
  addressLine2: '',
  townOrCity: 'Calais',
  county: 'Pas-de-Calais',
  postcode: '62100',
  countryCode: 'FR',
  phone: '+33 3 21 00 00 00',
  email: 'jean.dupont@example.fr',
  ...overrides
})
