import { createServer } from 'node:http'
import Wreck from '@hapi/wreck'
import { getGlobalDispatcher, setGlobalDispatcher } from 'undici'

import { setupProxy } from './setup-proxy.js'
import { config } from '../../../../config/config.js'
import { listenAsRecordingProxy } from '../../test-helpers/recording-proxy.js'
import { restoreConfigAfterEach } from '../../test-helpers/restore-config-after-each.js'

const close = (server) => new Promise((resolve) => server.close(resolve))

const listenAnsweringWithUrl = async () => {
  const server = createServer((request, response) => {
    response.writeHead(200, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ url: request.url }))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return server
}

describe('setupProxy through a real proxy', () => {
  restoreConfigAfterEach(['httpProxy'])
  const originalDispatcher = getGlobalDispatcher()
  const originalWreckAgents = { ...Wreck.agents }
  let proxy
  let proxyUrl
  let requestLines
  let target
  let targetAddress

  beforeAll(async () => {
    ;({ proxy, proxyUrl, requestLines } = await listenAsRecordingProxy())
    target = await listenAnsweringWithUrl()
    targetAddress = `127.0.0.1:${target.address().port}`
  })

  afterEach(() => {
    setGlobalDispatcher(originalDispatcher)
    Object.assign(Wreck.agents, originalWreckAgents)
    requestLines.length = 0
  })

  afterAll(async () => {
    await close(target)
    await close(proxy)
  })

  test('sends a fetch and a Wreck call to the proxy and returns what the target answered', async () => {
    config.set('httpProxy', proxyUrl)
    setupProxy()

    const fetched = await fetch(`http://${targetAddress}/fetched`)
    const { payload: wrecked } = await Wreck.get(
      `http://${targetAddress}/wrecked`,
      { json: true }
    )

    expect({
      fetched: await fetched.json(),
      wrecked,
      requestLines
    }).toEqual({
      fetched: { url: '/fetched' },
      wrecked: { url: '/wrecked' },
      requestLines: [
        `GET http://${targetAddress}/fetched`,
        `GET http://${targetAddress}/wrecked`
      ]
    })
  })

  test('sends an HTTPS fetch and an HTTPS Wreck call to the proxy as tunnels to the host', async () => {
    config.set('httpProxy', proxyUrl)
    setupProxy()

    await expect(fetch(`https://${targetAddress}/fetched`)).rejects.toThrow()
    await expect(
      Wreck.get(`https://${targetAddress}/wrecked`)
    ).rejects.toThrow()

    expect(requestLines).toEqual([
      `CONNECT ${targetAddress}`,
      `CONNECT ${targetAddress}`
    ])
  })

  test('sends neither call to a proxy when none is configured', async () => {
    config.set('httpProxy', null)
    setupProxy()

    await fetch(`http://${targetAddress}/fetched`)
    await Wreck.get(`http://${targetAddress}/wrecked`)

    expect(requestLines).toEqual([])
  })
})
