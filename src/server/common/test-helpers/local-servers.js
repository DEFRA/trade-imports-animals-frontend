import { createServer } from 'node:http'
import { createServer as createTcpServer } from 'node:net'

import { statusCodes } from '../constants/status-codes.js'

/**
 * Starts an HTTP server on a free port of 127.0.0.1.
 *
 * @param {import('node:http').RequestListener} handler - answers each request
 * @returns {Promise<import('node:http').Server>} the listening server
 */
export const listenOnFreePort = async (handler) => {
  const server = createServer(handler)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return server
}

/**
 * Answers a request with 200 and a JSON body holding the path it asked for.
 *
 * @type {import('node:http').RequestListener}
 */
export const answerWithUrl = (request, response) => {
  response.writeHead(statusCodes.ok, { 'content-type': 'application/json' })
  response.end(JSON.stringify({ url: request.url }))
}

/**
 * Stops a server listening and waits for its open connections to end.
 *
 * @param {import('node:http').Server | import('node:net').Server} server
 * @returns {Promise<void>}
 */
export const closeServer = (server) =>
  new Promise((resolve) => server.close(resolve))

/**
 * Starts a TCP server on a free port of 127.0.0.1 that accepts every
 * connection and never writes to it.
 *
 * @returns {Promise<{ port: number, closeAll: () => Promise<void> }>}
 *   its port, and a function that ends every connection and stops it
 */
export const listenWithoutAnswering = async () => {
  const sockets = new Set()
  const server = createTcpServer((socket) => sockets.add(socket))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const closeAll = () => {
    sockets.forEach((socket) => socket.destroy())
    return closeServer(server)
  }
  return { port: server.address().port, closeAll }
}
