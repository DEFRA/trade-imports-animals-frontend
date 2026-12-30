export const sessionOrganisationId = (credentials) =>
  credentials?.organisationId

/** Owning organisation on the verified session, or undefined when unauthenticated. */
export const organisationIdOf = (request) =>
  sessionOrganisationId(request?.auth?.credentials)
