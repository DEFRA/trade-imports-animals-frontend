# Architecture: layers and composition

The application separates reusable platform machinery from obligation-set data and
journey presentation. Dependency Cruiser enforces the boundaries in
[`.dependency-cruiser.cjs`](../../../../.dependency-cruiser.cjs).

## L1: composition and registry

The files directly under `src/server/app/` compose the application.
[`src/server/app/routes.js`](../routes.js) is only the export barrel; the per-set
gateways it re-exports — [`routes-live-animals.js`](../routes-live-animals.js)
and [`routes-germinal-products.js`](../routes-germinal-products.js) — and
[`src/server/router.js`](../../router.js), which reads each set's `SET_BASE`
from its `set.js`, are the only production modules outside a set that import
`sets/**`. Each gateway builds its plugin with
[`buildSetPlugin()`](../set-plugin.js).
[`src/server/router.js`](../../router.js) mounts each gateway under its own
prefix and redirects `/` to the default set.

At boot, each gateway registers its mount and, inside its own set
context:

- gives its set's obligations manifest to
  [`configureObligationSet()`](../model/obligations/manifest.js)
- gives feature bindings to
  [`configureFulfilmentRegistry()`](../bridge/fulfilment-registry.js)
- gives journey sections, task rows, the row status rule, flow-only keys, the entry guard
  target, the Import Notification Service type question address, the set's entry
  page, layout, an optional status strip label and section captions to
  [`configureJourneyFlow()`](../flow/journey-flow.js)
- builds the obligation-to-page dispatch index with
  [`buildDispatch()`](../flow/dispatch.js)
- injects records and session adapters through
  [`configureRecords()`](../engine/persistence/records.js) and
  [`configureSession()`](../engine/persistence/session.js)
- registers the journey cookies `journeyCookieNames()` lists (see
  [`session.js`](../engine/persistence/session.js)), the entry guard and
  the Hapi routes

The purity and binding-coverage assertions run after those registrations and before
routes are added to the server.

## L2: set-agnostic platform

The reusable code lives in these directories:

- `model/` — pure obligation evaluation, state queries and helper metadata
- `bridge/` — the translation between obligations and page-shaped fulfilments
- `engine/` — stateful reads, writes and abstract persistence ports
- `flow/` — dispatch, gates, prerequisites, navigation, the entry guard, the task row status rule, the stored-answer row and card validity, the section caption lookup and injected journey policy
- `services/` — IO adapters and reference-data services
- `lib/` — small generic helpers, including validation
- `shared/` — set-neutral controller and template support: the layout, error summary, save actions and section caption templates, the kit, copy loading, paging, paths, the trail, set context, the one-line address summary, and the arrival-date window. Each set's documents feature keeps its own browser script, accepted file types and size limit, download content type and scan polling schedule
- `analysis/` — journey simulation and reachability tooling

Pages belong to their set. Each set keeps its own full copy of every page it
shows — controller, template, copy, validation, view model and tests — in its
journey's feature folder, even when another set shows an identical page.
`shared/` and `lib/` never hold a page, and shared code takes no per-set flag,
hook, option or branch.

`src/shared/` holds pure helpers that both the browser bundle (`src/client/`) and the server import, such as `escape-html.js`.

Production L2 code does not import a set. Set and journey data arrive through L1
configuration.

A fully empty nested instance, such as a unit with no stored leaf, vanishes on
round-trip, so its unmet `anyOf` cannot be flagged. A fully empty top-level entry
is caught by its unconditional mandatory leaves.

## L3: obligation sets

Each set owns its manifest and section declarations under
`sets/<set>/obligations/`. An obligation set may use L2 model helpers,
but it does not import a journey.

A set's manifest is
`src/server/app/sets/<set-id>/obligations/index.js`, such as
[`live-animals`](../sets/live-animals/obligations/index.js) and
[`germinal-products`](../sets/germinal-products/obligations/index.js).
The generic manifest accessors remain in
[`src/server/app/model/obligations/manifest.js`](../model/obligations/manifest.js).

## L4: journeys

A journey owns page identity, controllers, templates, copy, bindings, its one page
order, task rows and entry page. The session holds no record of how a notification
was started. The entry guard, which lives in `flow/entry-guard.js` and reads the set and its entry page at request time, lets a notification that holds a committed user answer through
and sends any other notification on a guarded path to the journey's entry page.
On a guarded path, the guard itself answers a notification that cannot be found
with the service's standard page not found (404), on every page, the review
included, before any page runs, and sends nothing to the entry page or the
notification list. Of the exempt paths, cancel-amend and delete answer a
reference they cannot find with the same standard page not found; the amend
page and the copy post open the set's own notification list.
Journeys may use their own set and L2 APIs. They do not import another journey or
another set.

Each set's linear journey uses two Nunjucks roots configured in
[`src/config/nunjucks/nunjucks.js`](../../../config/nunjucks/nunjucks.js):

- `src/server/app` resolves shared views such as `shared/layout.njk`
- `src/server/app/sets` resolves journey views

Its configuration is
`src/server/app/sets/<set-id>/journeys/linear/config.js`, such as
[`live-animals`](../sets/live-animals/journeys/linear/config.js):

```js
export const TEMPLATES = '<set-id>/journeys/linear'
export const LAYOUT = 'shared/layout.njk'
```

## Enforced boundaries

Dependency Cruiser scans all of `src/server/app`. Its error-level rules prevent:

- L2 production imports from `sets/**`
- set imports outside `routes.js` and the per-set `routes-<set-id>.js` gateways
- obligations importing journeys
- one journey importing a sibling journey
- one set importing another set
- engine imports from services or higher runtime layers
- model, bridge and flow imports that cross their allowed boundaries
- circular dependencies

The bridge reaches nothing in `flow`: the journey's flow-only keys are held in
[`bridge/flow-only-keys.js`](../bridge/flow-only-keys.js) and forwarded there by
`configureJourneyFlow`, and the check-your-answers readiness roll-up reaches
[`bridge/readiness-config.js`](../bridge/readiness-config.js) by injection from
the set's gateway. Unconfigured, that seam is
fail-closed.

Tests may compose real layers, but production code cannot use test exemptions.

## Feature folders

A feature's production controllers do not share controller logic with another
feature's controllers. The rule covers production controllers only, never test
support. Importing a sibling feature's helper — a page identity, a view-model
function or a test helper — is fine.

## Shared controller support: `shared/kit.js`

[`shared/kit.js`](../shared/kit.js) holds what every journey page does the same
way:

- page chrome: `base()`, `setlessBase()`, `journeyStrip()` and `SURFACES`
- errors: `errorSummary()`, `fieldError()` and `logRefusal()`
- where a POST goes next: `hubExitTarget()` and `nextTarget()`, which follow
  the save choice of the request, or one passed to them
- the save choice a request carries: `requestSaveChoice()`, and for a form the
  upload service returns the browser with, `returnedSaveChoice()`
- where a page's Back link goes: `trailBackLink()`, with `carryTrail()` and `pushTrail()` for the links that keep the trail
- the return marker a sub-page round trip carries: `withReturnMarker()` and `readReturnMarker()`
- saving: `recoverableSave()` and `pageRoutes()`
- date fields: `readDateAnswer()`, `dateTextOf()` and `dateField()`

[`shared/trail.js`](../shared/trail.js) owns the trail and return marker operations, and `kit.js` re-exports them.

A helper belongs in `kit.js` only when every journey page could use it and it
names no feature, set or page. Validation rules go in
[`lib/validate/`](../lib/validate/index.js), copy in the feature's `copy/`
folder, and backend calls in `services/`.

## How this repo does common things

### Concurrency token

Every journey page carries the journey's `concurrencyToken`: `kit.base()` puts
it on the view and the template posts it back in a hidden field. A save whose
token is stale throws `STALE_CONCURRENCY_TOKEN`. `kit.pageRoutes()` turns that
into a redirect to the same page with `?staleAction=1`, and logs it. The save
checks the token the request loaded, not the one posted, so a post that
changes another service before it saves, such as Upload documents deleting a
document's upload, first calls `assertPostedConcurrencyTokenIsCurrent()` with
the journey it loaded. That throws the same refusal before anything is
deleted, and `kit.pageRoutes()` answers it the same way. The
declaration is the exception: it posts the token the review was rendered with,
so it declares exactly what the trader reviewed. Every page carries the
current token, so a posted token alone cannot prove the post came from the
review: the review also records the token it rendered in the session, and the
declaration refuses a token the session has not recorded.

The amend confirmation page is the other exception: it changes no answer, so
its form posts the crumb alone and relies on the status re-check in
`amendableJourney` to refuse an amend that is no longer possible.

### POST redirects

A POST that saves redirects (post, redirect, get): to `kit.nextTarget()` on
success, or to the page a refusal names. A POST that fails validation
re-renders the page with status 400 and does not redirect. A POST that
renders again and saves nothing covers the transporters list and the party
pickers, which search in place; the transit countries page after Add and
Remove, because it holds its working list in hidden fields until Continue;
and the declaration, which renders straight from the review's `step=review`
post so it can carry the reviewed token. Two pages save and then render on
purpose, because they hold work the trader has not saved anywhere else yet:

- the commodity search page re-renders after a search, Clear all or a
  per-species removal, because it holds the search rows and the ticks on
  screen. With JavaScript the same post goes to the page's results route,
  which renders only the results; what it stores is set out in the
  [multi-select search README](../../common/components/multi-select-search/README.md#what-the-page-supplies)
- Commodity details re-renders after a removal, because the quantity fields
  hold numbers the trader has typed and not yet saved, which a redirect would
  drop. Its removal names the entry it drops rather than its position, so a
  resubmitted post is refused rather than taking a row the trader never
  pressed.

### Page title

A controller passes the page's own title to `kit.base()`.
[`shared/layout.njk`](../shared/layout.njk) builds the `<title>` from it: the
error prefix when the page shows an error summary, then the page title, the
service name and GOV.UK. A page never builds its own `<title>`.

The closing word is `layout.govukSuffix` in the shared copy. It is the GOV.UK
brand name, not translated text, so [`shared/copy.cy.js`](../shared/copy.cy.js)
carries the same `GOV.UK` value as [`shared/copy.en.js`](../shared/copy.en.js),
and [`copy-parity.test.js`](../copy-parity.test.js) allowlists it as identical.

### Backend HTTP clients

Each call to an HTTP dependency (journey backend, address book, reference data,
CDP uploader) lives in its own module under `services/`, for example
[`services/ports/client.js`](../services/ports/client.js) and
[`services/persistence/records/real/http/`](../services/persistence/records/real/http/send.js).
A controller calls the service, never `fetch`. Call counting and metrics
helpers wrap a client; they do not hold one.

A client never calls `fetch` directly either. It goes through
[`backendFetch`](../../common/helpers/backend-client/backend-fetch.js) or
[`measureExternalResponse` and `measureExternalCall`](../../common/helpers/metrics/external-call-metrics.js),
under a fixed operation name, so every call records its metric, log line and
availability. Each operation is listed in
[`services/dependency-operations.test.js`](../services/dependency-operations.test.js),
which proves every listed call records one success or one failure under its
dependency and operation. A new client call adds its row there.

### Outbound proxy

On CDP every outbound call goes through the proxy `HTTP_PROXY` names.
[`setupProxy`](../../common/helpers/proxy/setup-proxy.js) wires it one way:

- `fetch`: `createProxyDispatcher` gives npm undici's `ProxyAgent` when a
  proxy is set, and a plain `Agent` when none is, with the same options on
  both, set as the global dispatcher. `backendFetch` builds its own from the
  same function and keeps its two-second connect timeout on either route.
  `connectTimeout`, not `connect.timeout`, is the option that also bounds the
  connection to the proxy. undici waits for the proxy's answer to a `CONNECT`
  (an `https://` target) under the proxy client's `headersTimeout`, 300 seconds
  by default, not `connectTimeout`. So with a `connectTimeout`, the proxy
  client waits that long instead, and a `CONNECT` it times out fails as a
  connect timeout, which `backendFetch` retries once like any connection that
  did not open.
- Neither route reads `http_proxy`, `HTTPS_PROXY` or `https_proxy`: only
  `HTTP_PROXY`, through config, decides whether a call goes through the proxy.
- Wreck, and Bell through it: Node's own `http.Agent` and `https.Agent` with
  `proxyEnv`, so no package patches Node's HTTP modules for the whole process.

`NODE_USE_ENV_PROXY=1` was not chosen: it reaches only Node's default agents
and the default fetch dispatcher, not Wreck's own agents or a dispatcher passed
to one `fetch`, so it would still need both of the above. No `NO_PROXY` is
read: every call, `cdp-int` hosts included, goes through the proxy as CDP
designs it.

[`setup-proxy.real.test.js`](../../common/helpers/proxy/setup-proxy.real.test.js)
and the proxy cases in
[`backend-fetch.real.test.js`](../../common/helpers/backend-client/backend-fetch.real.test.js)
send real calls through a local recording proxy.

## Logging

A branch that changes what a request does — a refusal, a redirect away from the
normal next page, a retry or a fallback — logs once through `request.logger`,
so the line carries the request's trace id. The message is fixed text and the
context goes in the fields CDP keeps, as the workspace's
`docs/best-practices/logging.md` maps them: the journey id as `event.reference`
(written through `eventFields`), the reason as `event.reason`, and every other
value the decision turned on in `tenant.message`, written
`<name> <value>, <name> <value>` by `tenantFields`. A journey line carries the
organisation as `tenant.id` only where its code passes an `organisationId`: the
two address-return lines ("Returned address not found, party page shown again",
"Returned address could not be read, party page shown again"), "Amendment
started", "Confirmation refused", "New notification opened", and the two
transporter lines ("Transporter type question will restart blank: the trader
never saved an add for it", "Address book unavailable while checking a stored
transporter pick is still on the list; falling back to the shipped list"). Every
other journey line writes no `tenant.id`. A records-layer backend refusal
("Backend refused request", "Backend refusal code could not be read", "Backend
refused fulfilment read") also carries the signed-in user as `user.id`, read
with the organisation from the request's store that `runInRequestContext`
enters. Log a caught error as `{ err }`, never only its message.

A refusal of the user's own input logs nothing: one the user can correct on the
form as rendered (a blank answer, a typed value that fails its rule, or a
choice the form offers that the page then refuses, such as a country already
added). Every other refusal that shows the page again (a state refusal, a
tampered post or an id the page does not hold, a bare 400, another service
refusing what this one accepted) calls `kit.logRefusal(request, { ...details })`
once, before it renders, whatever status code it answers with. The line is
info unless `level` is `warn` (another service refusing what this one
accepted). It writes the journey id as `event.reference` and a named `reason`
as `event.reason`, and puts the error codes and any other values the branch
decided on in `tenant.message`, as `<name> <value>`.

Every line keeps to
[CDP's logging schema](https://github.com/DEFRA/cdp-documentation/blob/main/how-to/logging-json-schema.md),
which drops any other field without an error. `eventFields`,
`tenantFields`, `userFields` and `responseStatusFields` in
[`common/helpers/logging/log-fields.js`](../../common/helpers/logging/log-fields.js)
put the journey id and a refusal reason, the organisation and every other value,
the user and a dependency's status in their schema fields.
[`journeyLogArguments`](../../common/helpers/logging/journey-log-arguments.js)
writes a journey line through them: the journey id and reason as event fields,
an `organisationId` as `tenant.id` and every other value in `tenant.message`,
under the fixed message. A line written through `request.logger` for any
request except `/public`, `/health` and `/favicon.ico`, which write no request
lines, also carries `url.path`, `http.request.method` and `http.request.id`,
which the logger's mixin adds from a record of the request the logger logs for
([`request-log-fields.js`](../../common/helpers/logging/request-log-fields.js)).
The mixin adds `trace.id` to any line written while a traced request is
handled.
The logger the tests record with fails the test on a line CDP's log pipeline
would not keep whole.

`fieldErrors` is an optional map of field key to the message the page shows; it
fills `errorCodes` (the keys, never the messages). The
[documents page](../sets/live-animals/journeys/linear/features/documents/controller.js)
passes it when scans are not cleared, because the user cannot correct that on
the page. The
[consignment-details removal](../sets/live-animals/journeys/linear/features/commodities/consignment-details/remove/post-remove.js)
of a line that is not there is the example of a refusal that passes its reason.

`kit.recoverableSave()` takes the request and logs every save fallback once at
info, with the journey as `event.reference` and any ids the page passes it put
in `tenant.message`. `recoverableSave`
writes the fallback line; a page's fallback callback only builds the response.
A journey backend refusal is logged with its `err` and the journey as
`event.reference` where it is raised, and marked as logged, so the fallback
line leaves `err` out; any other caught error goes on the fallback line as
`err`. The error page's `catchAll` writes the 5xx `Request failed` line by the
same rule, so one refused call writes its stack once. Both skip a marked error
through `journeyLogArguments`, which leaves `err` out with `errFieldUnlessLogged` in
[`common/helpers/logging/logged-error.js`](../../common/helpers/logging/logged-error.js).

A refusal answered by a redirect logs its own named line with the journey id
and the reason.

The canonical example is the declaration refusal in
[`declaration/controller.js`](../sets/live-animals/journeys/linear/features/declaration/controller.js):

```js
request.logger.info(
  ...journeyLogArguments(
    {
      journeyId: journey.journeyId,
      reason,
      status: journey.status,
      concurrencyToken: journey.concurrencyToken,
      postedConcurrencyToken: postedConcurrencyToken(request.payload ?? {})
    },
    'Declaration refused'
  )
)
```

`reason` is one of the `DECLARATION_REFUSAL` values, written as
`event.reason`, so support can filter on each reason by name.

Nothing logs a request or response body at INFO.
