import { describe, expect, it } from 'vitest'

import { currentUserId, userIdOf, withUserId } from './user-id.js'

describe('userIdOf', () => {
  it("Should give the Defra ID contact id as the user id of a trader's request", () => {
    expect(
      userIdOf({
        auth: { credentials: { contactId: 2100010101, sub: 's-1' } }
      })
    ).toBe('2100010101')
  })

  it("Should give the Entra subject as the user id of a B2B user's request", () => {
    expect(userIdOf({ auth: { credentials: { sub: 'entra-oid-1' } } })).toBe(
      'entra-oid-1'
    )
  })

  it('Should give no user id to a request with no session', () => {
    expect(userIdOf({})).toBeUndefined()
  })
})

describe('withUserId', () => {
  it('Should hold the user id for the function it runs, and none outside it', () => {
    expect(currentUserId()).toBeUndefined()

    const held = withUserId('u-1', () => currentUserId())

    expect(held).toBe('u-1')
    expect(currentUserId()).toBeUndefined()
  })
})
