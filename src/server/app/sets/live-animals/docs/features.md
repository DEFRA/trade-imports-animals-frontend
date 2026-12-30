# Live-animals feature anatomy

The linear journey keeps pages under
`src/server/app/sets/live-animals/journeys/linear/features/`. Each feature is a
vertical slice of page identity, controllers, copy, templates, bindings and tests.

## Page identity

A `page.js` exports `{ id, slug, maturity }` (plus an authored `gate` where needed and `subPage: true` on a page reached only from the page that opens it) and imports nothing. The controller spreads the
same object into `meta`, while
[`journeys/linear/flow/flow.js`](../journeys/linear/flow/flow.js) uses it in section
order. Keeping the identity leaf import-free avoids a controller–flow module cycle.

## Page maturity

`maturity` is the page's level in the phase banner: one of the ids in
[`page-maturity/levels.js`](../../../page-maturity/levels.js) (`exploring`,
`detailing`, `agreed`, `readyForLive`), written as a string so `page.js` stays
import-free. A page that sets none is Exploring.

The banner reads the level from the page the matched route carries.
`kit.pageRoutes()` puts the page on each route it builds. A hand-written route
that renders a page uses `kit.pageRouteOptions(page)` in place of
`kit.routeOptions`. A feature with no `page.js` of its own, such as the hub, adds
one to hold its level. A route that carries no page shows no level.

A page's level changes through a reviewed pull request.

A page at `agreed` or `readyForLive` is signed off.

## Collecting controllers

[`journeys/linear/features/additional-details/controller.js`](../journeys/linear/features/additional-details/controller.js)
is a complete collecting page. A controller normally owns:

- `meta: { ...page, collects: [...] }`
- a shared render helper for GET and POST errors
- GET prefill from `state.get()`
- POST parsing and validation
- canonical writes through the engine
- navigation through `kit.nextTarget()`
- a GET route from `kit.pageRoutes()`, plus a POST when the page has a post
  handler (check your answers, whose Continue posts to the declaration, is
  GET-only)

Controllers use the platform engine, validation and shared-kit APIs. They do not
call the evaluator or service persistence adapters directly.

## Copy and templates

User-facing text lives in English and Welsh copy modules beside the feature. A
template extends `shared/layout.njk`. The layout resolves from the
`src/server/app` Nunjucks root. A feature's own template is named under the
journey prefix from [`journeys/linear/config.js`](../journeys/linear/config.js):
`live-animals/journeys/linear`. Every page this set shows lives in its own
feature folder, complete, even when another set shows the same page.

[`src/server/app/copy-convention.test.js`](../../../copy-convention.test.js) requires
a complete copy folder for a templated feature.
[`src/server/app/copy-parity.test.js`](../../../copy-parity.test.js) requires both
locales to have the same shape.

## Bindings

Each collecting feature imports live-animals obligation objects into its
`evaluation.js` and binds page fields with `scalar()` or `grouped()`.
[`journeys/linear/features/evaluation.js`](../journeys/linear/features/evaluation.js)
exports all bundles as `featureEvaluationBindings`.

L1 gives that array to the generic fulfilment registry. Registration rejects
missing or duplicate leaf ownership, wrong group depth and inconsistent group
descriptors.

## Controller and route registration

[`journeys/linear/features/index.js`](../journeys/linear/features/index.js) exports:

- `dispatchPages`, containing every flow page `meta`, including a page whose
  `collects` is empty
- `allRoutes`, containing every controller route, including shell, action and
  off-flow pages without `meta`

`buildDispatch(dispatchPages)` builds page, slug and obligation-owner indexes. L1
passes `allRoutes` to Hapi.

## Flow sections and task rows

A feature folder is not automatically a flow section or a hub row.

- `journeys/linear/flow/flow.js` defines the journey's one page order, the order
  Overview lists its tasks in, which Save and continue follows.
- `journeys/linear/flow/task-rows.js` groups pages into hub work items; the platform's `rowStatus` in `flow/section-status.js` decides
  when a notification is ready to submit. It decides nothing about where Save and
  continue goes.
- `journeys/linear/features/hub/controller.js` derives its groups from the flow sections, one per section that holds a task row's first page.

See [Journey flow and gates](journey-flow-and-gates.md).

## Collections

Collections use hand-written controllers over generic engine operations.

- [`documents/controller.js`](../journeys/linear/features/documents/controller.js)
  keeps its entry form and read-back list on one page.
- [`commodities/search/search.controller.js`](../journeys/linear/features/commodities/search/search.controller.js)
  reconciles selected lines before the details page edits them. Its results
  route renders only the results, for the page's multi-select search to swap
  in. What it stores is set out in the
  [multi-select search README](../../../../common/components/multi-select-search/README.md#what-the-page-supplies).
- [`commodities/animal-identification/animal-identification.controller.js`](../journeys/linear/features/commodities/animal-identification/animal-identification.controller.js)
  manages a nested collection within one commodity line.

The engine supplies collection facts and mutation primitives. The feature owns rows,
links, copy and validation. See [Add a repeatable collection](add-a-collection.md).

## What the upload handlers refuse

A correlation handle that arrives from the browser is used only when it has the
shape the journey mints, because a separator or a dot segment would otherwise
reach a backend URL path. A download echoes a content type only when the journey
accepts it on the way in, and serves anything else as bytes, so the browser never
renders it.

## Tests

Controller and copy tests sit beside the feature. Browser specs use
`*.fit.spec.js` and run in the Playwright `features` project. Feature tests include
initial and error-state accessibility checks. See
[Testing the live-animals set and journey](testing.md).
