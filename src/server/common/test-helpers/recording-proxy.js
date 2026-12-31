import { createServer, request as forwardRequest } from 'node:http'
import { connect } from 'node:net'

const tunnelTo = (proxied, clientSocket, head) => {
  const [host, port] = proxied.url.split(':')
  const targetSocket = connect(Number(port), host, () => {
    clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n')
    targetSocket.write(head)
    targetSocket.pipe(clientSocket)
    clientSocket.pipe(targetSocket)
  })
  targetSocket.on('error', () => clientSocket.destroy())
  clientSocket.on('error', () => targetSocket.destroy())
  targetSocket.on('close', () => clientSocket.destroy())
  clientSocket.on('close', () => targetSocket.destroy())
}

const forwardTo = (proxied, response) => {
  const forwarded = forwardRequest(
    proxied.url,
    { method: proxied.method, headers: proxied.headers },
    (targetResponse) => {
      response.writeHead(targetResponse.statusCode, targetResponse.headers)
      targetResponse.pipe(response)
    }
  )
  forwarded.on('error', () => response.destroy())
  proxied.pipe(forwarded)
}

/**
 * Starts an HTTP proxy on a free local port that records the request line of
 * every request it receives, then tunnels a CONNECT to its target and
 * forwards any other request to the absolute URL it names.
 *
 * @returns {Promise<{ proxy: import('node:http').Server, proxyUrl: string, requestLines: string[] }>}
 *   the listening proxy, its URL, and the request lines it has recorded so far
 */
export const listenAsRecordingProxy = async () => {
  const requestLines = []
  const record = (proxied) =>
    requestLines.push(`${proxied.method} ${proxied.url}`)
  const proxy = createServer((proxied, response) => {
    record(proxied)
    forwardTo(proxied, response)
  })
  proxy.on('connect', (proxied, clientSocket, head) => {
    record(proxied)
    tunnelTo(proxied, clientSocket, head)
  })
  await new Promise((resolve) => proxy.listen(0, '127.0.0.1', resolve))
  return {
    proxy,
    proxyUrl: `http://127.0.0.1:${proxy.address().port}`,
    requestLines
  }
}
