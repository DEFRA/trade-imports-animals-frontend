import { expect, it } from 'vitest'

import { addedAddressBannerCookie } from '../../engine/persistence/session.js'
import { driveHandler } from '../../engine/test-support.js'
export const addedAddressBannerState = (addressName) => ({
  [addedAddressBannerCookie()]: { name: addressName }
})

const cookiesLeftBy = (requestState, { cookies, unstated }) => ({
  ...Object.fromEntries(
    Object.entries(requestState).filter(([name]) => !unstated.includes(name))
  ),
  ...cookies
})

export const expectAddedAddressBannerShownOnce = async (getHandler) => {
  const firstState = addedAddressBannerState('New Farm')
  const first = await driveHandler(getHandler, { state: firstState })
  const second = await driveHandler(getHandler, {
    journeyId: first.journeyId,
    state: cookiesLeftBy(firstState, first)
  })

  expect(first.view.context.successBanner).toEqual({
    titleText: 'Success',
    text: 'New Farm address added to your address book'
  })
  expect(first.unstated).toEqual([addedAddressBannerCookie()])
  expect(second.view.context.successBanner).toBeNull()
}

export const itNamesEachPartyInItsAddLinkAndFeedsItFromItsCopy = ({
  parties,
  copy
}) => {
  it('Should name each party in its add link', () => {
    expect(parties.map(({ id }) => copy.parties[id].add)).toEqual([
      'Add a place of origin',
      'Add a consignor',
      'Add a consignee',
      'Add an importer',
      'Add a place of destination'
    ])
  })

  it('Should feed each party its title, hint and error from the copy', () => {
    for (const party of parties) {
      expect(party.title).toBe(copy.parties[party.id].title)
      expect(party.hint).toBe(copy.parties[party.id].hint)
      expect(party.error).toBe(copy.parties[party.id].error)
    }
  })
}
