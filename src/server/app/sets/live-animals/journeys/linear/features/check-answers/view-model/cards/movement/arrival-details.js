import * as countries from '../../../../../../../../../services/countries/index.js'
import * as ports from '../../../../../../../../../services/ports/index.js'
import { copyFor } from '../../../../../../../../../shared/copy.js'
import { meansOfTransportLabel } from '../../../../../../../../../shared/transport-pages/means-of-transport-label.js'
import {
  portOfEntryPage,
  transitCountriesPage
} from '../../../../transport/page.js'
import { copy as transportEn } from '../../../../transport/copy/copy.en.js'
import { copy as transportCy } from '../../../../transport/copy/copy.cy.js'
import { copy as en } from '../../../copy/copy.en.js'
import { copy as cy } from '../../../copy/copy.cy.js'
import { changeAction, editableActions } from '../../rows/change-link.js'
import { row } from '../../rows/summary-row.js'
import { dateText } from '../../rows/value-text.js'
import { toArray } from '../../../../../../../../../lib/to-array.js'

const copy = copyFor({ en, cy })
const transportCopy = copyFor({ en: transportEn, cy: transportCy })

const transitCountriesApply = (scope) => scope.has('transitedCountries')

const transitCountriesGroups = async ({
  journeyId,
  changeLinkTrail,
  answers,
  scope,
  readOnly
}) => {
  if (!transitCountriesApply(scope)) {
    return []
  }
  const labels = await Promise.all(
    toArray(answers.transitedCountries).map(countries.countryDisplayLabel)
  )
  return [
    {
      heading: copy.groups.transitCountries,
      rows: [
        {
          ...row(copy.rows.transitedCountries, labels.join(', ')),
          ...editableActions({
            readOnly,
            actions: changeAction(
              { journeyId, changeLinkTrail },
              transitCountriesPage.slug,
              copy.hidden.rows.transitCountries
            )
          })
        }
      ]
    }
  ]
}

/**
 * The arrival details card of the review.
 *
 * @returns {Promise<object>} the card: where and when the consignment lands,
 * what it arrives on and, when transit countries apply, the countries it
 * travels through.
 */
export const arrivalDetailsCard = async ({
  journeyId,
  changeLinkTrail,
  answers,
  scope,
  readOnly
}) => ({
  id: 'arrivalDetails',
  title: copy.cards.arrivalDetails,
  ...editableActions({
    readOnly,
    actions: changeAction(
      { journeyId, changeLinkTrail },
      portOfEntryPage.slug,
      copy.hidden.cards.arrivalDetails
    )
  }),
  rows: [
    row(
      copy.rows.portOfEntry,
      (await ports.label(answers.portOfEntry)) ?? answers.portOfEntry
    ),
    row(copy.rows.arrivalDate, dateText(answers.arrivalDateAtPort)),
    row(
      copy.rows.meansOfTransport,
      meansOfTransportLabel(
        transportCopy.portOfEntry.means.options,
        answers.meansOfTransport
      )
    ),
    row(copy.rows.transportIdentification, answers.transportIdentification),
    row(
      copy.rows.transportDocumentReference,
      answers.transportDocumentReference
    )
  ],
  groups: await transitCountriesGroups({
    journeyId,
    changeLinkTrail,
    answers,
    scope,
    readOnly
  })
})
