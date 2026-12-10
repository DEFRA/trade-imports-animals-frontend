import { journeyEventFields } from '../../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../../common/helpers/logging/message-naming.js'
import * as state from '../../../../../../engine/index.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../../../../../lib/http-status.js'
import { dashboardPath, pagePath } from '../../../../../../shared/paths.js'
import * as kit from '../../../../../../shared/kit.js'
import { redirectUnlessOwnTransporterType } from './own-transporter-type.js'
import { transportersPage } from './page.js'
import { listHref } from './transporters/list-view-model.js'
import {
  clearedEnteredTransporterPatch,
  clearEnteredTransporter,
  justAddedTransporterNamePatch,
  storeEnteredTransporter
} from './transporter-add-session.js'

export const CANCEL_ACTION = 'cancel'

const isCancelAction = (payload) => payload?.action === CANCEL_ACTION

export const CANCEL_LOG_MESSAGE =
  'Transporter add cancelled: the trader returned to the notifications list'

const cancelTransporterAdd = async (request, h, transporterType) => {
  const { journey, flowOnlyAnswers } = await state.get(request, h)
  await clearEnteredTransporter(request, h, flowOnlyAnswers, transporterType)
  request.logger.info(
    journeyEventFields({ journeyId: journey.journeyId, reason: 'cancelled' }),
    messageNaming(CANCEL_LOG_MESSAGE, { transporterType })
  )
  return h.redirect(dashboardPath())
}

const rememberWhatWasEntered = async (request, h, transporterType, values) => {
  const { flowOnlyAnswers } = await state.get(request, h)
  await storeEnteredTransporter(
    request,
    h,
    flowOnlyAnswers,
    transporterType,
    values
  )
}

const rerenderFormAfterFailedSave = async (
  request,
  h,
  { transporterType, values, render }
) => {
  await state.commit(request, h, justAddedTransporterNamePatch(null))
  const { journey } = await state.get(request, h)
  await rememberWhatWasEntered(request, h, transporterType, values)
  return (
    await render(request, h, journey, values, { recoverableError: true })
  ).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
}

const saveEnteredTransporter = (request, h, entered) => {
  const { transporterType, values, record, saveTransporterToAddressBook } =
    entered
  return kit.recoverableSave(
    request,
    async () => {
      const { flowOnlyAnswers } = await state.get(request, h)
      await state.commit(request, h, {
        transporterType,
        ...(await record(values)),
        ...clearedEnteredTransporterPatch(flowOnlyAnswers, transporterType),
        ...justAddedTransporterNamePatch(values.nameOrOrganisationName)
      })
      return saveTransporterToAddressBook(request, values)
    },
    () => rerenderFormAfterFailedSave(request, h, entered),
    { transporterType }
  )
}

const redirectToListWithAddedTransporterChosen = async (
  request,
  h,
  addressBookTransporterId
) => {
  await state.commit(request, h, justAddedTransporterNamePatch(null))
  return h.redirect(
    listHref(request.params.journeyId, {
      selectedId: addressBookTransporterId,
      trail: kit.requestTrail(request)
    })
  )
}

const commitAddressBookTransporterId = (
  request,
  h,
  { transporterType, values, record },
  addressBookTransporterId
) =>
  kit.recoverableSave(
    request,
    async () =>
      state.commit(request, h, {
        transporterType,
        ...(await record(values, addressBookTransporterId))
      }),
    () =>
      redirectToListWithAddedTransporterChosen(
        request,
        h,
        addressBookTransporterId
      ),
    { transporterId: addressBookTransporterId }
  )

export const saveTransporterDetails =
  ({
    transporterType,
    trimmedValues,
    formErrors,
    record,
    render,
    saveTransporterToAddressBook
  }) =>
  async (request, h) => {
    const payload = request.payload ?? {}

    if (isCancelAction(payload)) {
      return cancelTransporterAdd(request, h, transporterType)
    }

    const redirect = await redirectUnlessOwnTransporterType(
      request,
      h,
      transporterType
    )
    if (redirect) {
      return redirect
    }

    const values = trimmedValues(payload)
    const allErrors = await formErrors(payload)
    if (Object.keys(allErrors).length > 0) {
      const { journey } = await state.get(request, h)
      await rememberWhatWasEntered(request, h, transporterType, values)
      return (
        await render(request, h, journey, values, { errors: allErrors })
      ).code(HTTP_STATUS_BAD_REQUEST)
    }

    const entered = {
      transporterType,
      values,
      record,
      render,
      saveTransporterToAddressBook
    }
    const { value: addressBookTransporter, failure: saveFailure } =
      await saveEnteredTransporter(request, h, entered)
    if (saveFailure) {
      return saveFailure
    }

    const { failure: idFailure } = await commitAddressBookTransporterId(
      request,
      h,
      entered,
      addressBookTransporter.id
    )
    if (idFailure) {
      return idFailure
    }

    return h.redirect(
      kit.carryTrail(
        request,
        pagePath(request.params.journeyId, transportersPage.slug)
      )
    )
  }
