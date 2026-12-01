import { pagePath } from '../../../../../../shared/paths.js'
import * as kit from '../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { consignmentAddressesPageController } from '../../../../../../shared/consignment-addresses/page-controller.js'
import { addressesSection } from '../../../../../../shared/consignment-addresses/page-sections.js'
import { insetAddressLines } from '../../../../../../shared/consignment-addresses/party-picker/view-model/address-lines.js'
import { addressesPage as page } from './page.js'
import { cphNumberPage } from '../cph-number/page.js'
import { displayedCphNumber } from '../cph-number/shape.js'
import { permanentAddressPage } from '../permanent-address/page.js'
import {
  anyLineNeedsPermanentAddress,
  everyAddressableAnimalHasPermanentAddress,
  PLACE_OF_DESTINATION
} from '../permanent-address/cards.js'
import { permanentAddressesFromStoredAnswers } from '../permanent-address/saved-addresses.js'
import { PARTIES } from './parties.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

export { SAME_AS_REFUSAL } from '../../../../../../shared/consignment-addresses/page-controller.js'

const copy = copyFor({ en, cy }).page

const cphSection = (request, journeyId, answers) => {
  const href = kit.carryTrail(request, pagePath(journeyId, cphNumberPage.slug))
  const cphNumber = answers.countyParishHoldingCph
  return addressesSection({
    id: 'cph',
    title: copy.cph.title,
    hint: copy.cph.hint,
    add: { href, text: copy.cph.add },
    chosen: cphNumber && {
      lines: [displayedCphNumber(cphNumber)],
      changeHref: href
    }
  })
}

const oneAddressCoversEveryAddressableAnimal = (permanentAddresses) =>
  permanentAddresses.length === 1 ||
  permanentAddresses.every(
    ({ permanentAddressOrigin }) =>
      permanentAddressOrigin === PLACE_OF_DESTINATION
  )

const oneAddressChosen = (permanentAddress, href) => ({
  name: permanentAddress.name,
  lines: insetAddressLines(permanentAddress),
  changeHref: href
})

const countOfAnimalsChosen = (count, href) => ({
  lines: [copy.permanentAddress.addedForAnimals(count)],
  changeHref: href
})

const permanentAddressSection = (
  request,
  journeyId,
  answers,
  evaluation,
  permanentAddresses
) => {
  if (!anyLineNeedsPermanentAddress(answers, evaluation)) {
    return null
  }
  const href = kit.carryTrail(
    request,
    kit.withReturnMarker(
      pagePath(journeyId, permanentAddressPage.slug),
      page.slug
    )
  )
  const everyAnimalAnswered =
    permanentAddresses.length > 0 &&
    everyAddressableAnimalHasPermanentAddress(answers, evaluation)
  return addressesSection({
    id: 'permanentAddress',
    title: copy.permanentAddress.title,
    hint: copy.permanentAddress.leadIn,
    bullets: copy.permanentAddress.bullets,
    add: { href, text: copy.permanentAddress.add },
    chosen:
      everyAnimalAnswered &&
      (oneAddressCoversEveryAddressableAnimal(permanentAddresses)
        ? oneAddressChosen(permanentAddresses[0].permanentAddress, href)
        : countOfAnimalsChosen(permanentAddresses.length, href))
  })
}

const cphAndPermanentAddressSections = async ({
  request,
  journeyId,
  answers,
  scope,
  evaluation
}) => {
  const permanentAddresses = await permanentAddressesFromStoredAnswers(
    answers,
    evaluation
  )
  return [
    ...(scope.has('countyParishHoldingCph')
      ? [cphSection(request, journeyId, answers)]
      : []),
    ...[
      permanentAddressSection(
        request,
        journeyId,
        answers,
        evaluation,
        permanentAddresses
      )
    ].filter(Boolean)
  ]
}

export const { meta, routes } = consignmentAddressesPageController({
  page,
  copy,
  parties: PARTIES,
  extraSections: cphAndPermanentAddressSections
})
