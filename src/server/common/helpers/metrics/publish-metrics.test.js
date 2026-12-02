import { onTestFinished, vi } from 'vitest'
import { Metrics } from '@defra/cdp-metrics'

import {
  countEventInBackground,
  publishMetricsInBackground
} from './publish-metrics.js'
import {
  EMF_TEST_NAMESPACE,
  recordEmfDocuments
} from '../../test-helpers/emf-documents.js'
import {
  ECS_PLATFORM_FIELDS,
  ecsError,
  recordEcsLogLines
} from '../../test-helpers/ecs-log-lines.js'

const FLUSH_FAILURE = 'agent unavailable'

const failEveryFlush = () => {
  const metricsLogger = {
    setNamespace: vi.fn(() => metricsLogger),
    putMetric: vi.fn(() => metricsLogger),
    flush: vi.fn().mockRejectedValue(new Error(FLUSH_FAILURE))
  }
  const getMetricsLogger = vi
    .spyOn(Metrics.prototype, 'getMetricsLogger')
    .mockReturnValue(metricsLogger)
  onTestFinished(() => getMetricsLogger.mockRestore())
}

describe('publish metrics', () => {
  const ecsLog = recordEcsLogLines()
  const emf = recordEmfDocuments()

  test('counting an event publishes a count of 1 with exactly the dimensions given', async () => {
    countEventInBackground('journey.validation.failure', { page: 'origin' })

    const document = await emf.onlyDocument()
    const directive = document._aws.CloudWatchMetrics[0]
    expect(directive).toEqual({
      Namespace: EMF_TEST_NAMESPACE,
      Dimensions: [['page']],
      Metrics: [{ Name: 'journey.validation.failure', Unit: 'Count' }]
    })
    expect(document.page).toBe('origin')
    expect(document['journey.validation.failure']).toBe(1)
  })

  test('counting an event with frozen dimensions publishes it', async () => {
    countEventInBackground(
      'external.dependency.error',
      Object.freeze({ dependency: 'redis' })
    )

    expect((await emf.onlyDocument()).dependency).toBe('redis')
  })

  test('counting an event with no dimensions publishes it under the empty dimension set', async () => {
    countEventInBackground('journey.started')

    const document = await emf.onlyDocument()
    expect(document._aws.CloudWatchMetrics[0].Dimensions).toEqual([[]])
    expect(document['journey.started']).toBe(1)
  })

  test('a document that cannot be written is logged at warn with the error, and its metric names and dimensions in the message', async () => {
    failEveryFlush()

    publishMetricsInBackground(
      { dependency: 'address-book', operation: 'list-addresses' },
      [
        { name: 'external.call.duration', value: 2, unit: 'Milliseconds' },
        { name: 'external.call.failure', value: 0, unit: 'Count' }
      ]
    )

    await vi.waitFor(() => expect(ecsLog.lines()).toHaveLength(1))
    expect(ecsLog.lines()).toEqual([
      {
        ...ECS_PLATFORM_FIELDS,
        'log.level': 'warn',
        message:
          'Could not publish metrics external.call.duration, external.call.failure for dependency address-book, operation list-addresses',
        error: ecsError(FLUSH_FAILURE)
      }
    ])
  })

  test('a document with no dimensions that cannot be written is logged without a dangling "for"', async () => {
    failEveryFlush()

    countEventInBackground('journey.started')

    await vi.waitFor(() => expect(ecsLog.lines()).toHaveLength(1))
    expect(ecsLog.lines()[0].message).toBe(
      'Could not publish metrics journey.started'
    )
  })
})
