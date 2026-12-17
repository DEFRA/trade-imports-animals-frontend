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
  recordCdpCheckedLines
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
  const ecsLog = recordCdpCheckedLines()
  const emf = recordEmfDocuments()

  test('Should publish a count of 1 with exactly the dimensions given when counting an event', async () => {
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

  test('Should publish a counted event whose dimensions are frozen', async () => {
    countEventInBackground(
      'external.dependency.error',
      Object.freeze({ dependency: 'redis' })
    )

    expect((await emf.onlyDocument()).dependency).toBe('redis')
  })

  test('Should publish a counted event with no dimensions under the empty dimension set', async () => {
    countEventInBackground('journey.started')

    const document = await emf.onlyDocument()
    expect(document._aws.CloudWatchMetrics[0].Dimensions).toEqual([[]])
    expect(document['journey.started']).toBe(1)
  })

  test('Should log a document that cannot be written at warn with the error, and its metric names and dimensions in tenant.message', async () => {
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
        message: 'Could not publish metrics',
        tenant: {
          message:
            'metricNames external.call.duration,external.call.failure, dependency address-book, operation list-addresses'
        },
        error: ecsError(new Error(FLUSH_FAILURE))
      }
    ])
  })

  test('Should log a document with no dimensions that cannot be written with only its metric names in tenant.message', async () => {
    failEveryFlush()

    countEventInBackground('journey.started')

    await vi.waitFor(() => expect(ecsLog.lines()).toHaveLength(1))
    expect(ecsLog.lines()[0].tenant).toEqual({
      message: 'metricNames journey.started'
    })
  })
})
