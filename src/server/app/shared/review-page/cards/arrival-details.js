import * as countries from '../../../services/countries/index.js'
import * as ports from '../../../services/ports/index.js'
import { meansOfTransportLabel } from '../../transport-pages/means-of-transport-label.js'
import { changeAction, editableActions } from '../rows/change-link.js'
import { row } from '../rows/summary-row.js'
import { dateText, toArray } from '../rows/value-text.js'

const transitCountriesApply = (scope) => scope.has('transitedCountries')

const transitCountriesGroups = async (
  { copy, transitCountriesPage },
  { journeyId, changeLinkTrail, answers, scope, readOnly }
) => {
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
 * The arrival details card of a set's review.
 *
 * @param {object} binding
 * @param {object} binding.copy - the set's review copy.
 * @param {object} binding.transportCopy - the set's transport copy.
 * @param {object} binding.portOfEntryPage - the page that collects the arrival details.
 * @param {object} binding.transitCountriesPage - the page that collects the transit countries.
 * @returns {Function} `({ journeyId, changeLinkTrail, answers, scope, readOnly }) =>
 * Promise<object>`, the card: where and when the consignment lands, what it
 * arrives on and, when transit countries apply, the countries it travels through.
 */
export const arrivalDetailsCardOf = ({
  copy,
  transportCopy,
  portOfEntryPage,
  transitCountriesPage
}) => {
  return async ({ journeyId, changeLinkTrail, answers, scope, readOnly }) => ({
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
    groups: await transitCountriesGroups(
      { copy, transitCountriesPage },
      {
        journeyId,
        changeLinkTrail,
        answers,
        scope,
        readOnly
      }
    )
  })
}
