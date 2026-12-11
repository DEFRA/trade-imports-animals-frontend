import { journeyEventFields } from '../../../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../../../common/helpers/logging/message-naming.js'
import { linkActionButton } from '../../../../../../../../common/components/link-action-button.js'
import { pagePath } from '../../../../../../../shared/paths.js'
import { TEMPLATES } from '../../../config.js'
import * as state from '../../../../../../../engine/index.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../../../../../../lib/http-status.js'
import { hasErrors } from '../../../../../../../lib/validate/index.js'
import * as kit from '../../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { organisationIdOf } from '../../../../../../../../common/helpers/organisation-id.js'
import { transporterAddPage, transportersPage as page } from '../page.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import {
  chosenTransporterType,
  storedEnteredTransporter,
  takeAddedTransporterBanner,
  TRANSPORTER_TYPE_RESTART,
  transporterTypeRestartPatch
} from '../transporter-add-session.js'
import {
  chosenTransporterOfType,
  savedTransporterOf,
  transporterAnswer
} from './transporter-record.js'
import {
  FIRST_PAGE,
  pageAskedForLoggingInvalid,
  servedPageLoggingClamp
} from '../../../../../../../shared/paging.js'
import { listHref, listViewModel, pageToOpen } from './list-view-model.js'
import { listedTransporters } from './listed-transporters.js'
import { TRANSPORTERS_A_PAGE } from './page-size.js'
import { matchingTransporters } from './rows.js'
import { selectedTransporterSummary } from './selected-transporter.js'
import { validation } from './validate.js'

export const meta = {
  ...page,
  collects: ['transporterType', 'commercialTransporter', 'privateTransporter'],
  validation
}
const view = `${TEMPLATES}/features/transport/transporters/transporters`

const copy = copyFor({ en, cy }).transporters

export const REMOVE_ACTION = 'remove-transporter'

const availableTransporters = async (request) =>
  listedTransporters(organisationIdOf(request))

const isSearchAction = (payload) => payload.action === 'search'

const isRemoveAction = (payload) => payload.action === REMOVE_ACTION

const firstValueOf = (queryValue) =>
  Array.isArray(queryValue) ? queryValue[0] : queryValue

const askedPageLoggingInvalid = (request, requestedPage) =>
  pageAskedForLoggingInvalid(requestedPage, {
    logger: request.logger,
    journeyId: request.params.journeyId,
    message:
      'Transporter list page is not a page number, serving the first page'
  })

const selectedIdFor = (answers) => savedTransporterOf(answers)?.id

const listedContent = async (
  request,
  journey,
  { query, narrowBy, page: requestedListPage, selectedId }
) => {
  const available = await availableTransporters(request)
  const found = matchingTransporters(available, narrowBy)
  const requestedPage =
    requestedListPage ??
    pageToOpen({
      found,
      selectedId,
      searched: narrowBy.trim() !== ''
    })
  const servedPageNumber = servedPageLoggingClamp(
    requestedPage,
    found.length,
    TRANSPORTERS_A_PAGE,
    {
      logger: request.logger,
      journeyId: journey.journeyId,
      message:
        'Transporter list page is past the last page, serving the last page'
    }
  )
  const trail = kit.requestTrail(request)
  const hrefForPage = (number) =>
    listHref(journey.journeyId, {
      query: narrowBy,
      page: number,
      selectedId,
      trail
    })
  const list = listViewModel({
    available,
    found,
    page: servedPageNumber,
    selectedId,
    returnPath: hrefForPage(servedPageNumber),
    hrefForPage
  })
  return {
    query,
    selectedId,
    page: list.page,
    selectedInList: list.selectedInList,
    announcement: list.announcement,
    pagination: list.pagination,
    transporterRows: list.rows,
    transporterTableRows: list.tableRows,
    queryMatchesNothing: matchingTransporters(available, query).length === 0
  }
}

const summaryContent = (request, journey, answers, savedTransporter) => ({
  selectedId: savedTransporter.id,
  selectedTransporter: selectedTransporterSummary(
    savedTransporter,
    answers.transporterType
  ),
  changeHref: listHref(journey.journeyId, {
    selectedId: savedTransporter.id,
    trail: kit.requestTrail(request)
  }),
  removeButtonHtml: linkActionButton({
    action: REMOVE_ACTION,
    text: copy.selected.remove,
    hiddenText: copy.selected.hiddenSuffix
  })
})

const render = async (
  request,
  h,
  current,
  values,
  {
    errors = {},
    recoverableError = false,
    successBanner = null,
    savedTransporter = null
  } = {}
) => {
  const { journey, answers } = current
  const content = savedTransporter
    ? summaryContent(request, journey, answers, savedTransporter)
    : await listedContent(request, journey, {
        query: String(values.query ?? ''),
        narrowBy: String(values.narrowBy ?? ''),
        page: values.page,
        selectedId: values.selectedId
      })
  return h.view(view, {
    ...kit.base(copy.title, {
      backLink: kit.trailBackLink(request),
      journey,
      page,
      recoverableError,
      successBanner
    }),
    copy,
    errors,
    errorSummary: kit.errorSummary(errors, {
      href: (field) => (content.queryMatchesNothing ? '#search' : `#${field}`)
    }),
    addHref: kit.carryTrail(
      request,
      pagePath(journey.journeyId, transporterAddPage.slug)
    ),
    ...content
  })
}

const transporterTypeHasLinkedAnswer = (
  answers,
  flowOnlyAnswers,
  transporterType
) =>
  Boolean(chosenTransporterOfType(answers, transporterType)) ||
  Boolean(storedEnteredTransporter(flowOnlyAnswers, transporterType))

const restartTransporterTypeIfAbandoned = async (
  request,
  h,
  answers,
  flowOnlyAnswers,
  journeyId
) => {
  const transporterType =
    chosenTransporterType(flowOnlyAnswers) ?? answers.transporterType
  if (
    !transporterType ||
    flowOnlyAnswers?.[TRANSPORTER_TYPE_RESTART] ||
    transporterTypeHasLinkedAnswer(answers, flowOnlyAnswers, transporterType)
  ) {
    return
  }
  request.logger.info(
    journeyEventFields({ journeyId }),
    messageNaming(
      'Transporter type question will restart blank: the trader never saved an add for it',
      { transporterType }
    )
  )
  await state.commit(request, h, transporterTypeRestartPatch())
}

const savedTransporterToSummarise = ({ answers, errors, query }) => {
  const listQueryParameters = ['selected', 'search', 'page']
  return hasErrors(errors) ||
    listQueryParameters.some((parameter) => query[parameter] !== undefined)
    ? null
    : (savedTransporterOf(answers) ?? null)
}

const get = async (request, h) => {
  const current = await state.get(request, h)
  const { answers, storedAnswers, flowOnlyAnswers } = current
  const { errors } = await validation.onStored(answers, {
    request,
    storedAnswers
  })
  await restartTransporterTypeIfAbandoned(
    request,
    h,
    answers,
    flowOnlyAnswers,
    current.journey.journeyId
  )
  const successBanner = await takeAddedTransporterBanner(
    request,
    h,
    flowOnlyAnswers,
    copy.addedBanner
  )
  const search = String(request.query.search ?? '')
  return render(
    request,
    h,
    current,
    {
      query: search,
      narrowBy: search,
      page: askedPageLoggingInvalid(request, request.query.page),
      selectedId: firstValueOf(request.query.selected) ?? selectedIdFor(answers)
    },
    {
      errors,
      successBanner,
      savedTransporter: savedTransporterToSummarise({
        answers,
        errors,
        query: request.query
      })
    }
  )
}

const searchList = async (request, h, payload) => {
  const query = String(payload.search ?? '')
  const current = await state.get(request, h)
  return render(request, h, current, {
    query,
    narrowBy: query,
    page: FIRST_PAGE,
    selectedId:
      payload.transporter || payload.selected || selectedIdFor(current.answers)
  })
}

const listPathCarryingTrail = (request) =>
  kit.carryTrail(request, pagePath(request.params.journeyId, page.slug))

const clearedTransporterPatch = () =>
  Object.fromEntries(meta.collects.map((answerName) => [answerName, undefined]))

const removeTransporter = async (request, h) => {
  const { answers, journey } = await state.get(request, h)
  const { failure } = await kit.recoverableSave(
    request,
    () => state.commit(request, h, clearedTransporterPatch()),
    async () => {
      const current = await state.get(request, h)
      return (
        await render(
          request,
          h,
          current,
          {},
          {
            recoverableError: true,
            savedTransporter: savedTransporterOf(current.answers)
          }
        )
      ).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
    }
  )
  if (failure) {
    return failure
  }
  request.logger.info(
    journeyEventFields({ journeyId: journey.journeyId }),
    messageNaming('Transporter removed from the notification', {
      transporterType: answers.transporterType
    })
  )
  return h.redirect(listPathCarryingTrail(request))
}

const saveChosenTransporter = async (request, h, payload) => {
  const query = String(payload.search ?? '')
  const postedPage = askedPageLoggingInvalid(request, payload.page)
  const records = await availableTransporters(request)
  const { values, errors } = await validation.onSubmit(
    { ...payload, transporter: payload.transporter || payload.selected },
    { records }
  )
  if (hasErrors(errors)) {
    const current = await state.get(request, h)
    return (
      await render(
        request,
        h,
        current,
        { query, narrowBy: query, page: postedPage },
        { errors }
      )
    ).code(HTTP_STATUS_BAD_REQUEST)
  }

  const chosen = records.find((record) => record.id === values.transporter)
  const { value: committed, failure } = await kit.recoverableSave(
    request,
    () => state.commit(request, h, transporterAnswer(chosen)),
    async () => {
      const current = await state.get(request, h)
      return (
        await render(
          request,
          h,
          current,
          {
            selectedId: chosen?.id,
            query,
            narrowBy: query,
            page: postedPage
          },
          { recoverableError: true }
        )
      ).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
    }
  )
  if (failure) {
    return failure
  }

  const { scope } = committed
  return h.redirect(kit.nextTarget(request, page, scope))
}

const post = async (request, h) => {
  const payload = request.payload ?? {}
  if (isSearchAction(payload)) {
    return searchList(request, h, payload)
  }
  if (isRemoveAction(payload)) {
    return removeTransporter(request, h)
  }
  return saveChosenTransporter(request, h, payload)
}

export const routes = kit.pageRoutes(page, { get, post })
