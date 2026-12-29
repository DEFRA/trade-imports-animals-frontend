import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { GenericContainer, Wait } from 'testcontainers'
import { containerImage } from '../containers/container-image.js'

const firstNodePort = 6379
const nodeCount = 3
const clusterPorts = Array.from(
  { length: nodeCount },
  (_, index) => firstNodePort + index
)

const writeSelfSignedCertificate = (directory) => {
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-days',
      '1',
      '-subj',
      '/CN=localhost',
      '-addext',
      'subjectAltName=IP:127.0.0.1,DNS:localhost',
      '-addext',
      'basicConstraints=critical,CA:TRUE',
      '-keyout',
      path.join(directory, 'key.pem'),
      '-out',
      path.join(directory, 'cert.pem')
    ],
    { stdio: 'pipe' }
  )
}

/**
 * Starts a three-node Redis cluster that accepts only TLS, on host ports
 * 6379, 6380 and 6381 of 127.0.0.1, with a self-signed certificate for
 * 127.0.0.1 that no default trust store holds.
 *
 * @returns {Promise<{ certificateBase64: string, stop: () => Promise<void> }>}
 *   the certificate, base64-encoded PEM as a TRUSTSTORE_ variable holds it,
 *   and a function that stops the cluster
 */
export const startTlsRedisCluster = async () => {
  const certificateDirectory = mkdtempSync(
    path.join(tmpdir(), 'redis-cluster-tls-')
  )
  writeSelfSignedCertificate(certificateDirectory)
  const startScript = fileURLToPath(
    new URL('./start-cluster.sh', import.meta.url)
  )

  const container = await new GenericContainer(containerImage('redis'))
    .withExposedPorts(
      ...clusterPorts.map((port) => ({ container: port, host: port }))
    )
    .withCopyFilesToContainer([
      {
        source: path.join(certificateDirectory, 'cert.pem'),
        target: '/tls/cert.pem'
      },
      {
        source: path.join(certificateDirectory, 'key.pem'),
        target: '/tls/key.pem'
      },
      { source: startScript, target: '/start-cluster.sh', mode: 0o755 }
    ])
    .withEntrypoint(['/bin/sh'])
    .withCommand(['/start-cluster.sh'])
    .withWaitStrategy(Wait.forLogMessage('Redis cluster ready'))
    .start()

  const certificateBase64 = readFileSync(
    path.join(certificateDirectory, 'cert.pem')
  ).toString('base64')
  rmSync(certificateDirectory, { recursive: true })

  return {
    certificateBase64,
    stop: async () => {
      await container.stop()
    }
  }
}
