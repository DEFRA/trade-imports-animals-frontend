import { describe, expect, it } from 'vitest'

import {
  currentOrganisationId,
  currentUserId,
  withRequestIds
} from './request-context.js'

const ORGANISATION_ID = 'org-scoped'
const USER_ID = 'u-1'

const heldIds = () => ({
  organisationId: currentOrganisationId(),
  userId: currentUserId()
})

describe('withRequestIds', () => {
  it('Should hold the organisation and user ids for the function it runs', () => {
    expect(
      withRequestIds(
        { organisationId: ORGANISATION_ID, userId: USER_ID },
        heldIds
      )
    ).toEqual({ organisationId: ORGANISATION_ID, userId: USER_ID })
  })

  it('Should hold no ids outside the function it runs', () => {
    withRequestIds(
      { organisationId: ORGANISATION_ID, userId: USER_ID },
      heldIds
    )

    expect(currentOrganisationId()).toBeUndefined()
    expect(currentUserId()).toBeUndefined()
  })

  it('Should hold only the ids it is given', () => {
    expect(
      withRequestIds({ organisationId: ORGANISATION_ID }, currentUserId)
    ).toBeUndefined()
  })
})
