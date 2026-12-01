# trade-imports-animals-frontend

[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=DEFRA_trade-imports-animals-frontend&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=DEFRA_trade-imports-animals-frontend)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=DEFRA_trade-imports-animals-frontend&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=DEFRA_trade-imports-animals-frontend)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=DEFRA_trade-imports-animals-frontend&metric=coverage)](https://sonarcloud.io/summary/new_code?id=DEFRA_trade-imports-animals-frontend)

The live-animals and germinal-products import notification journeys run on a shared obligation and journey platform. See the [platform documentation](src/server/app/docs/README.md), the [live-animals set and journey documentation](src/server/app/sets/live-animals/docs/README.md) and the [germinal-products set and journey documentation](src/server/app/sets/germinal-products/docs/README.md).

The shared type-ahead for choosing one thing is documented in the [accessible autocomplete guide](src/server/common/components/accessible-autocomplete/README.md). The shared search for choosing several things is documented in the [multi-select search guide](src/server/common/components/multi-select-search/README.md).

Run a set's unit suite from the frontend repo root: `npm run test:live-animals` or `npm run test:germinal-products`.

- [Requirements](#requirements)
  - [Node.js](#nodejs)
- [Server-side Caching](#server-side-caching)
- [Redis](#redis)
- [Local Development](#local-development)
  - [Setup](#setup)
  - [Development](#development)
  - [Production](#production)
  - [Npm scripts](#npm-scripts)
- [Auth](#authentication-trade-imports-defra-id-stub)
- [Docker](#docker)
  - [Development image](#development-image)
  - [Production image](#production-image)
  - [Local stack](#local-stack)
- [Lighthouse performance testing](#lighthouse)
- [SonarCloud](#sonarcloud)
- [Licence](#licence)

## Requirements

### Node.js

Node 26.13.1 or later, and npm 11.6.2 or later — the floor in `engines`.

To use the correct version of Node.js for this application, via nvm:

```bash
cd trade-imports-animals-frontend
nvm use
```

## Server-side Caching

We use Catbox for server-side caching. By default the service will use CatboxRedis when deployed and CatboxMemory for
local development.
You can override the default behaviour by setting the `SESSION_CACHE_ENGINE` environment variable to either `redis` or
`memory`.

Please note: CatboxMemory (`memory`) is _not_ suitable for production use! The cache will not be shared between each
instance of the service and it will not persist between restarts.

## Redis

Redis is an in-memory key-value store. Every instance of a service has access to the same Redis key-value store similar
to how services might have a database (or MongoDB). All frontend services are given access to a namespaced prefixed that
matches the service name. e.g. `my-service` will have access to everything in Redis that is prefixed with `my-service`.

The Redis client pins the RESP2 wire protocol (`protocol: 2` in `buildRedisClient`). ioredis 6 defaults to RESP3
(`HELLO 3`), and the session store talks RESP2 to ElastiCache.

## Call counts

For every page request it handles, the service counts the calls that request
made to its journey backend, the times it read the signed-in session record
from the session store, and every call it made to an HTTP dependency, by
dependency and operation (the journey backend included). Commands sent to the
session store are not counted there. A page
request is every request except `GET /health`,
`GET /favicon.ico`, the static asset route and `/call-counts` itself: form
posts, redirects, rendered pages, the 404 page and the document scan-status
poll all count. A backend call is one call to the journey backend through
`backendFetch`, counted once even when a refused or slow connection is
retried. A session resolution is one read of the session record by the auth
plugin or by the view context; the session state yar loads is not
counted.

A request's counts live in an `AsyncLocalStorage` store. hapi gives no public
hook that runs the whole request inside one async context, so the call-counts
plugin wraps each request's private `_lifecycle` and `_postCycle` methods to run
inside the store, the same way `@defra/hapi-tracing` keeps its trace id. A
view renders outside that async context, so a session resolution is counted
against the request it is read for rather than through the store.

Running totals are kept per route and served at `GET /call-counts`. `DELETE
/call-counts` clears them.

```json
{
  "service": "trade-imports-animals-frontend",
  "since": "2026-10-07T12:00:00.000Z",
  "totals": {
    "pageRequests": 2,
    "backendCalls": 3,
    "sessionResolutions": 4,
    "externalCalls": {
      "animals-backend": { "get-fulfilment": 2, "replace-notification": 1 },
      "address-book": { "list-addresses": 1 }
    }
  },
  "routes": [
    {
      "method": "get",
      "path": "/live-animals/notifications/{id}/origin",
      "pageRequests": 2,
      "backendCalls": 3,
      "sessionResolutions": 4,
      "externalCalls": {
        "animals-backend": { "get-fulfilment": 2, "replace-notification": 1 },
        "address-book": { "list-addresses": 1 }
      }
    }
  ]
}
```

| Variable                       | Default                        | Effect                                                                                                                             |
| ------------------------------ | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `CALL_COUNTS_ENDPOINT_ENABLED` | `true` locally, `false` on CDP | Serves `GET` and `DELETE /call-counts`, which need no sign-in                                                                      |
| `CALL_COUNTS_METRICS_ENABLED`  | `false` locally, `true` on CDP | Writes one EMF document per page request: `page.request.backend.calls` and `page.request.session.resolutions`, `request.kind=page` |

The performance-test suite reads these counts and reports the ratios; see Call
ratios in the trade-imports-performance-tests README.

## Proxy

We are using forward-proxy which is set up by default. To make use of this: `import { fetch } from 'undici'` then
because of the `setGlobalDispatcher(new ProxyAgent(proxyUrl))` calls will use the ProxyAgent Dispatcher

If you are not using Wreck, Axios or Undici or a similar http that uses `Request`. Then you may have to provide the
proxy dispatcher:

To add the dispatcher to your own client:

```javascript
import { ProxyAgent } from 'undici'

return await fetch(url, {
  dispatcher: new ProxyAgent({
    uri: proxyUrl,
    keepAliveTimeout: 10,
    keepAliveMaxTimeout: 10
  })
})
```

## Local Development

### Setup

Install application dependencies:

```bash
npm install
```

### Git hooks

`npm install` installs both hooks — `postinstall` runs
`npm run setup:husky`.

**`pre-commit` is cheap.** It runs `lint-staged`, which formats and
auto-fixes lint problems on the staged files only. No build, no tests. The
fixes land in the commit that caused them, which is the whole point of doing
it here: by push time the code is already committed, so a fixer would be
writing changes the commit does not contain.

**`pre-push` is the full gate.** It runs `npm run git:pre-push-hook`: format
check, lint and the unit suite (which builds the frontend first, via
`pretest`).

The slow half is on pre-push rather than pre-commit on purpose. The suite is
~3,400 tests with coverage on top of a production webpack build, mostly
fixed startup cost that does not shrink for a small change. Charging that to
every commit — including the ones you are about to squash — is what teaches
people to reach for `--no-verify`, which skips the cheap format and lint
checks as well. A push is the first point the work affects anyone else, so
the gate sits there.

Run the same gate by hand at any time with `npm run git:pre-push-hook`, or
just the fast half with `npm run git:pre-push-checks`.

If the hook reports that there is "nothing to re-run", the SonarCloud
pre-push gate in the
[trade-imports-workspace](https://github.com/DEFRA/trade-imports-workspace)
tooling has already run format, lint and the suite for that exact commit and
left a marker naming the verified SHA under `.cache/`; the hook skips rather
than repeating all of it. That gate runs the cheap checks before the build,
so a formatting slip fails in seconds instead of after a full suite. Without
that workspace — cloning this repo on its own — the full gate always runs
here.

### Development

To run the application in `development` mode run:

```bash
npm run dev
```

### Production

To mimic the application running in `production` mode locally run:

```bash
npm start
```

### Npm scripts

All available Npm scripts can be seen in [package.json](./package.json)
To view them in your command line run:

```bash
npm run
```

## AUTHENTICATION (trade-imports-defra-id-stub)

For local cross-service development the recommended path is the workspace
docker stack at https://github.com/DEFRA/trade-imports-workspace —
it stands the stub up alongside the frontend with the right env wiring;
no `/etc/hosts` edits required.

If running this service standalone against the stub on `localhost:3007`,
create an env file:

```
DEFRA_ID_OIDC_CONFIGURATION_URL=http://localhost:3007/idphub/b2c/b2c_1a_cui_cpdev_signupsigninsfi/.well-known/openid-configuration
DEFRA_ID_CLIENT_ID=8c5e0bd-8223-4908-a5aa-c9c1d7cddaac
DEFRA_ID_CLIENT_SECRET=test_value
DEFRA_ID_SERVICE_ID=aeaa0a80-15f3-48b2-8bd7-0e02874b3d32
DEFRA_ID_POLICY=b2c_1a_cui_cpdev_signupsigninsfi
```

### Cookie SameSite settings

| Cookie                       | SameSite         | Set by                                                            |
| ---------------------------- | ---------------- | ----------------------------------------------------------------- |
| Session cookie               | `Strict`         | fixed in the auth plugin                                          |
| Defra ID (Bell) state cookie | `Lax` by default | `DEFRA_ID_STATE_COOKIE_SAME_SITE` (`defraId.stateCookieSameSite`) |

The Defra ID callback is a cross-site, top-level navigation. A `Strict` state cookie is not sent on it, so sign-in fails.

## Docker

### Development image

> [!TIP]
> For Apple Silicon users, you may need to add `--platform linux/amd64` to the `docker run` command to ensure
> compatibility fEx: `docker build --platform=linux/arm64 --no-cache --tag trade-imports-animals-frontend`

Build:

```bash
docker build --target development --no-cache --tag trade-imports-animals-frontend:development .
```

Run:

```bash
docker run -p 3000:3000 trade-imports-animals-frontend:development
```

### Production image

Build:

```bash
docker build --no-cache --tag trade-imports-animals-frontend .
```

Run:

```bash
docker run -p 3000:3000 trade-imports-animals-frontend
```

### Local stack

The full local environment (MongoDB, Floci, Redis, the stubs, and every
trade-imports-animals service including this one) is the workspace stack in
[DEFRA/trade-imports-workspace](https://github.com/DEFRA/trade-imports-workspace):

```bash
# from the workspace root
tim docker up              # full stack from published images
tim docker dev             # built from local source under repos/
tim docker up -e frontend  # everything except this service (run it via npm run dev)
```

## Lighthouse

### Local usage

Start the workspace stack so the configured URLs are available on port 3000.
Then run:

```
npm run lighthouse
```

The URL list, score floors and contribution steps are in the
[Lighthouse guide](src/server/app/sets/live-animals/docs/lighthouse.md).

### SonarCloud

Instructions for setting up SonarCloud can be found in [sonar-project.properties](./sonar-project.properties).

## Licence

THIS INFORMATION IS LICENSED UNDER THE CONDITIONS OF THE OPEN GOVERNMENT LICENCE found at:

<http://www.nationalarchives.gov.uk/doc/open-government-licence/version/3>

The following attribution statement MUST be cited in your products and applications when using this information.

> Contains public sector information licensed under the Open Government license v3
