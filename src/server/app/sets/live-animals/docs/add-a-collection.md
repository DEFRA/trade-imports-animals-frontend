# How to add a repeatable collection

A collection is a group of obligations the user can add more than one of: the
consignment holds many commodity lines, a line holds many animal-identifier
records, the consignment holds many documents. Each occurrence is an
**instance** with its own fields. This guide shows you how to add one,
including a field that applies to only some instances.

Three live collections show the shape:

- [`journeys/linear/features/documents/controller.js`](../journeys/linear/features/documents/controller.js) — a top-level collection as a
  single-page add-another loop: the entry form and the read-back table sit on
  one page.
- [`journeys/linear/features/commodities/evaluation.js`](../journeys/linear/features/commodities/evaluation.js) — a top-level collection
  built as a two-page batch: a search page that reconciles the selection, and a
  consignment-details page that edits every line's quantities in place. This
  collection also carries a per-instance conditional field and a collection
  floor.
- The `animalIdentifiers` records inside each commodity line
  ([`journeys/linear/features/commodities/animal-identification/animal-identification.controller.js`](../journeys/linear/features/commodities/animal-identification/animal-identification.controller.js))
  — a collection nested one level down, with a per-instance count cap.

Every snippet below traces to one of them.

## 1. Declare the group and its members in the manifest

A collection is a **group obligation** plus the member obligations that point
at it. Put both in the matching section module exported by
[`obligations/index.js`](../obligations/index.js) — commodity
lines belong in `commodities/lines.js`, animal identifiers in
`commodities/identifiers.js`, and documents in `documents.js`. Import and
re-export every new obligation from
[`obligations/index.js`](../obligations/index.js), and
add it to that barrel's `obligations` array.

A group carries an `id` (a UUID used by canonical fulfilment) and a `name` (the
request-local answers key and DOM field name). It carries no `status` and no
value of its own. It becomes a group purely because other obligations name it
in their `within`:

```js
export const commodityLine = {
  id: '20e5f607-1829-4c3d-8abc-06d7e8f9a0b2',
  name: 'commodityLines',
  requires: {
    minEntries: 1,
    errorCode: 'obligation.commodityLine.atLeastOne'
  }
}

export const commodityCode = {
  id: '21f60718-192a-4d4e-8bcd-17e8f9a0b1c3',
  name: 'commodityCode',
  within: commodityLine,
  status: 'mandatory'
}
```

The `groups` array is derived, not hand-maintained — it is every obligation
some other obligation points at:

```js
export const groups = obligations.filter((o) =>
  obligations.some((other) => other.within === o)
)
```

Collection-level facts:

- **`within`** on a member references the group object by identity (a real
  import). A member with no `applyTo` is always in scope for every instance; a
  member with `applyTo` is scoped per instance (see step 2).
- Member names are the keys inside each request-local instance object
  (`answers.commodityLines[0].commodityCode`) and the DOM field names.
  They must be path-safe — no `.`, `[` or `]` — or `buildDispatch` throws at
  boot ([`src/server/app/flow/dispatch.js`](../../../flow/dispatch.js)).

Nesting is the same declaration one level deeper: a group whose `within` points
at another group. `unitRecord` (name `animalIdentifiers`) sits `within:
commodityLine`, so its instances live at
`answers.commodityLines[i].animalIdentifiers[j]`.

### Declare the feature-owned grouped bindings

The collection's feature owns the translation from those page fields to UUID
fulfilments. In `journeys/linear/features/<feature>/evaluation.js`, describe each group with its
page field, stable token and manifest obligation, then bind each leaf:

```js
const line = {
  field: 'commodityLines',
  token: 'line',
  obligation: commodityLine
}

const unit = {
  field: 'animalIdentifiers',
  token: 'unit',
  obligation: unitRecord
}

export const evaluationBindings = feature('commodities', [
  grouped({
    field: 'commodityCode',
    obligation: commodityCode,
    groups: [line]
  }),
  grouped({
    field: 'animalIdentifierEarTag',
    obligation: earTag,
    groups: [line, unit]
  })
])
```

Boot rejects a missing leaf, duplicate UUID owner, inconsistent group token, or
binding whose depth disagrees with the manifest's `within` chain. The resulting
fulfilment indexes (`line0`, `line0.unit1`) are positions within one canonical
snapshot, not durable identities for individual collection records. Every save
replaces the whole snapshot, so removing an earlier item may renumber the rest.

## 2. Add a per-instance conditional field

A conditional member is one that carries an `applyTo` closure. The closure
decides, per instance, whether the field is in scope. You build it with a
helper from [`src/server/app/model/obligations/helpers/index.js`](../../../model/obligations/helpers/index.js) —
no new syntax on the obligation itself:

```js
export const numberOfPackages = {
  id: '252a3b4c-5d6e-4b82-8f01-5bc2d3e4f507',
  name: 'numberOfPackages',
  within: commodityLine,
  status: 'optional',
  applyTo: allowListed(commodityCode, packageCountCommodityCodes, null, [
    numberOfPackagesReason
  ])
}
```

Each set declares its own commodity line obligations in its own
`obligations/sections/` folder, as this set does in
[`obligations/sections/commodities/lines.js`](../obligations/sections/commodities/lines.js).

`allowListed(gate, values, gatedParentGroup, reasons)` scopes the field to the
instances whose gate value is on the allow list. The **gated parent group**
argument is what makes it work at depth:

- **`null` gatedParentGroup** — the gate and the gated field sit at the same
  identity level. `numberOfPackages` and its gate `commodityCode` are both
  `within commodityLine`, so the field is in scope for exactly the lines
  whose own commodity code is allow-listed.
- **a group** — the gated field is deeper than its gate. The per-unit
  identifier fields (`passport`, `earTag`, …) are `within unitRecord` but gate
  on the line's `commodityCode` — and, where an identifier is asked of
  particular species, on the line's `speciesLatinName` as well, as
  `horseName` does through `allowListedPairs`. Both live one level up on the
  line. They pass `unitRecord` as the gatedParentGroup so the line-level
  decision fans down onto every unit in that line.

When an instance falls out of scope, the engine wipes that instance's stale
value — a field-level wipe inside one instance, not a whole-instance delete.
The reveal markup (show or hide the field as the user types) is page-side, in
the entry template. Scope and wipe stay in the model.

## 3. What the engine gives you free

Once the manifest declares the group, you write no scope or wipe code. The
evaluator ([`src/server/app/model/obligations/evaluator.js`](../../../model/obligations/evaluator.js))
evaluates the feature-assembled canonical map, so a two-line journey yields
`line0` and `line1` as independent instances; the request projection exposes
them as `commodityLines[0]` and `commodityLines[1]`.

- **Per-instance scope.** Every in-scope field of every instance is projected
  into the controller-facing scope through
  [`src/server/app/bridge/scope.js`](../../../bridge/scope.js).
- **Per-path wipe.** [`src/server/app/bridge/purge.js`](../../../bridge/purge.js) names
  exactly the out-of-scope paths that still hold data; the write layer destroys
  them.
- **Per-instance completeness.**
  [`src/server/app/bridge/collection-complete.js`](../../../bridge/collection-complete.js)
  answers whether one instance is complete; the group is complete when its
  `requires` floor is met and every instance is complete.
- **Dispatch coverage at depth.** Boot asserts every obligation, at every
  depth, is collected by exactly one page. A member inherits its owning page
  from the nearest ancestor group in the dotted path
  ([`src/server/app/flow/dispatch.js`](../../../flow/dispatch.js) `ownerOfObligation`), so a loop
  page declares only the group in `collects` — `['documents']` or
  `['commodityLines']` — and every member rides along.

## 4. Build the loop pages

A collection needs a hand-written loop controller. A repeating group has no
uniform-widget projection, so each loop owns its rows and copy. The controller
reads facts from the engine barrel
([`src/server/app/engine/index.js`](../../../engine/index.js)) and writes through it — it never
touches the evaluator directly.

`state.collectionView(answers, collectionPath)` returns facts only:
`[{ index, path, entry, complete }]`. No hrefs, no labels, no view-models. The
controller builds its own rows over those facts.

### The single-page loop (entry form + read-back on one page)

[`journeys/linear/features/documents/controller.js`](../journeys/linear/features/documents/controller.js) is
the page the flow knows about. It declares the group it collects and renders
both the entry form and the read-back table on one page, with a per-row Remove link to
the document's confirmation page:

```js
export const meta = { ...page, collects: ['documents'] }
```

While the add form is open, none of this loop's save buttons post to this
service. The entry carries a file, so every save button posts to a session on
the upload service, resolved as the page is rendered by
[`handlers/add-form-session.js`](../journeys/linear/features/documents/handlers/add-form-session.js):
the session this page view already opened where the request carries its handle
and no file has reached that session yet, and a newly opened one otherwise,
registered against the notification. The
controller calls it through `addFormSessionFields`, which reports an unavailable form
rather than failing the page when no session can be opened: the document list
stays readable and the Add form alone is refused, with its own message.

A session is opened per page view rather than per render, because every render
that opened one left a registration and an upload-service session behind that
the browser never returned with — a run of them for one document, since the
no-JS refresh link re-renders the page on every tick while a scan settles. The
handle travels in the refresh link's query and in a hidden field on the form,
under the one key `uploadSession`, and the session it names is looked up on the
notification the page belongs to rather than trusted from the handle alone. A
page view that carries no handle opens its own session, so two adds never share
one handle.

The session is then checked against the upload service before it is reused,
because an upload session takes one file and is closed to further files the
moment one arrives — whether it took that file or refused it. A handle whose
session has already taken a file therefore opens a new session instead of
reusing it, so no form this page renders can post to a session the upload
service would answer itself. A handle reaches this page from the refresh link's
query, from a hidden field on a form, and from any copy of either the browser
has kept, so the check belongs on the server and not only in the browser.

Two browser-side rules go with it, because a form carrying a dead session is
submitted before this service sees anything: the page is served with
`cache-control: no-store` so the browser keeps no copy of it, and the feature's
client bundle opens the page again by its own address when the browser hands
back a copy it kept anyway. A browser that keeps the page despite the header and
has no JavaScript is the one combination neither rule covers.

The client bundle,
[`documents/client/index.js`](../journeys/linear/features/documents/client/index.js),
turns the file input into a GOV.UK drop zone before anything else reads the
page, because the drop zone renames the input and puts a button in front of
it. That button takes over the field's id, while the input sits inside the
drop zone's wrapper. So an oversize error the browser shows has to point at,
and describe, the button, while the error class and the file itself still
belong to the input; without the drop zone the two are one element
([`oversize-validation/control.js`](../journeys/linear/features/documents/client/oversize-validation/control.js)).
The error message goes above the whole drop zone, not inside it. When the
browser shows its error, it first removes any error the server rendered with
the same id, so it also drops that id from the button's `aria-describedby`.
Keeping it would describe the button by the error twice and leave an
`aria-describedby` pointing at nothing once the error clears
([`oversize-validation/field-error.js`](../journeys/linear/features/documents/client/oversize-validation/field-error.js)).

A page holds one error summary, so an oversize error the browser shows joins
the list of a summary the server already rendered, and builds its own summary
only when there is none. GOV.UK Frontend initialises error summaries once, as
the page loads, so the bundle initialises a summary it builds itself; without
that, the summary's link would not move focus to the field. Its auto-focus
stays off, because the bundle focuses the summary's title in both cases: the
summary it built and the one it added to
([`oversize-validation/error-summary.js`](../journeys/linear/features/documents/client/oversize-validation/error-summary.js)).

While a scan is still checking, the bundle polls for its status. Once every
scan has settled, it opens the page again from the server, because a settled
scan can change whether Continue is allowed and can add a virus error. It opens
the page by its own address rather than reloading, because the page is also
shown in answer to a POST, when Continue was refused. When the polling gives
up, it shows the hint the server already rendered hidden
([`scan-status/poll.js`](../journeys/linear/features/documents/client/scan-status/poll.js)).

The upload service then returns the browser to this page on a GET carrying the
correlation handle the session was opened under. That GET is where the entry
is taken on: `claimReturnedUpload` reads back what was submitted, refuses it
by the page's own rules — the field rules, the file, and the collection's cap
— and otherwise appends it and routes on by `routeAfterClaim`. Save and add
another is followed by a redirect back to the page's clean path. Save and
continue and Save and return to overview go through
`leavePage` on the returned request. A reload adds nothing twice, because
`ownsUpload` stops a second append.

```js
await state.appendEntry(request, h, 'documents', claimed.entry)
```

The append creates the snapshot-local position — until it runs the entry lives
only in the upload session, never a half-created instance in the store. A
leaf-less entry has no canonical record from which to infer an instance and is
therefore not persisted. Collection forms should commit an entry only after
validation has produced at least one bound leaf.

The claim and the append are two writes to two services, so they can part
company: a claim that succeeds while the append fails leaves the upload service
holding the document and the notification not listing it. The page recovers
rather than reporting it. The failing render names the upload in
`unsavedDocument`, which puts the handle in a hidden `retryAddCorrelationId`
field, and a POST carrying that field runs the whole take-on again before any
other action on the page — safe to repeat because the claim endpoint replaces a
claimed document's details rather than adding a second document, and because
`ownsUpload` stops a second append. Continue is held back until the
notification lists every upload the service holds as claimed
(`handlers/unsaved-claim.js`), so the two cannot disagree about what the
notification contains while the trader carries on. Where the page cannot read
what the service holds, it holds Continue back too: the gate exists to stop a
document going missing, and trusting the collection alone is what let it go
missing.

While the add form is open, every save button sends the entry and its file to
the upload session, as Add does, and each carries its own choice. A save then
takes the entry on exactly as Add does, and goes on by the choice the returned
form carries: back to the page for Add, to the overview for Save and return to
overview, and on by its own choice for Save and continue too — a document the
scan is still checking does not hold any of them; only one the scan rejected
holds the trader on the page. An entry is started by any of its reference,
type, date of issue or a chosen file:
`startsADocument` in
[`form/payload.js`](../journeys/linear/features/documents/form/payload.js) owns
that rule. A started entry is refused on every save button rather than dropped:
the refusal keeps every answer typed, says what is missing, and adds nothing. A
form with no started entry is left unclaimed, and the browser goes on by its
save choice with no write.

When the add form is closed (no session could be opened, or the notification is
full), or a taken-on entry or a removal is waiting to be retried, the save
buttons post to the page. A payload there holding a started entry
is refused the same way by `refuseUnaddedDocument`, with "Upload a document" on
the file field where a session is open.

Remove is a link to a confirmation page, [`documents/delete`](../journeys/linear/features/documents/delete/),
that names the document being deleted. "Yes, delete" posts the remove action,
keyed by the document's upload id, to the documents page, so the page form's
crumb travels with it and no GET removes an entry. The branch first checks the
posted concurrency token against the notification it loaded, so a delete page
shown before another tab changed the notification deletes nothing: the
refusal goes back to Upload documents with `?staleAction=1`, through
`kit.pageRoutes()`. It then deletes the uploaded file through the upload
service (`tryDeleteUpload`). If the upload
service refuses the delete, the document is kept, a warning is logged and the
trader is returned to Upload documents. Only then does it splice the
instance out and reconcile, so anything left dangling out of scope is pruned
too:

```js
await state.removeEntry(request, h, 'documents', index)
```

The branch looks the document up by its upload id before writing. An id the
notification does not hold, whether another tab deleted the document or the
key was forged, redirects back to the documents page with one logged line, so a
stale action is never acted on against a different document.

[`animal-identification/remove/post-remove.js`](../journeys/linear/features/commodities/animal-identification/remove/post-remove.js)
looks the unit up before the write and refuses a missing one with one logged
refusal and a bad request.

A document is keyed by its upload id because each entry has a stable value of
its own to carry. An identifier unit's removal carries its species line's key
and the unit's position within that line, because a commodity line does have a
stable value: the line's key picks out the line, and the unit's position stays
positional within it, the same convention [`page-design.md`](page-design.md)
states for Commodity details.

`appendEntry` / `updateEntry` / `removeEntry` are the top-level convenience
forms; each delegates to the `…At` form with a single-segment path
([`src/server/app/engine/write/index.js`](../../../engine/write/index.js)).

### The batch split (search page + consolidated details page)

The commodities collection uses two pages. The SEARCH page
([`journeys/linear/features/commodities/search/search.controller.js`](../journeys/linear/features/commodities/search/search.controller.js))
declares the group in `collects` and, on save, hands the chosen search rows to
[`actions/commit-selection.js`](../journeys/linear/features/commodities/search/actions/commit-selection.js),
which reconciles one line per chosen search row (a commodity code plus a Latin
name) in a single write, then clears the stored search rows:

```js
await state.reconcileEntriesAt(
  request,
  h,
  ['commodityLines'],
  lineKey,
  rows.map(seedLine)
)
```

Each row carries `commodityCode`, `speciesLatinName` and `speciesCommonName` from the
search results the page showed.

`reconcileEntriesAt` keys existing instances by `keyOf`, keeps a still-selected
line's data (including its nested identifier records), and drops a deselected
line with wipe semantics. The CONSOLIDATED DETAILS page
([`journeys/linear/features/commodities/consignment-details/consignment-details.controller.js`](../journeys/linear/features/commodities/consignment-details/consignment-details.controller.js))
collects nothing (`collects: []`), renders the selected-commodities table with a
per-commodity Remove and an Add-another link, and saves every line's questions
in one `state.commit` inside `kit.recoverableSave`, writing the cleaned value of each question.

### The nested loop

The `animalIdentifiers` collection lives one level down, one card per commodity
line. It appends and removes on a two-segment-plus-index path:

```js
await state.appendEntryAt(
  request,
  h,
  ['commodityLines', index, 'animalIdentifiers'],
  unit
)
```

and reads its instances with the same `collectionView` call, deeper:

```js
state.collectionView(answers, ['commodityLines', index, 'animalIdentifiers'])
```

### Thread the trail through the loop

A collection page carries where the trader came from, whether it was reached from a
Change link on check-your-answers, the Overview, the dashboard or the page before it.
Wrap every internal link and redirect (row actions, Back, add, remove and save round
trips) in `kit.carryTrail(request, href)` so the trail survives the loop. Every
mid-loop action keeps the trader in the loop, on the page. The loop moves on only from
its exiting Continue, which goes to the next page in the journey's one page order
through `kit.nextTarget(request, page, scope)`, adding the collection page to the
trail. Save and return to overview goes to the Overview: a hub exit wins first via
`kit.hubExitTarget(request)`.

A collection page's Back link comes from the shared Back rule, `kit.trailBackLink(request)`,
like any other journey page.

## 5. Cap the count where the model demands it

Some collections cap their instance count at a sibling field. The declaration
is data, in [`src/server/app/bridge/obligation-source.js`](../../../bridge/obligation-source.js):

```js
export const ENTRY_CAP_FIELD_BY_COLLECTION = {
  animalIdentifiers: 'numberOfAnimalsQuantity'
}
```

Each `animalIdentifiers` collection is capped at its line's
`numberOfAnimalsQuantity`. The cap is computed by
[`src/server/app/engine/evaluate/cardinality.js`](../../../engine/evaluate/cardinality.js):

```js
export const collectionCapAt = (answers, collectionPath) => { … }
```

`collectionCapAt` reads the named sibling in the frame that holds the
collection and returns the cap, or `null` when there is no cap declared, the
count is unanswered, or the value is not a non-negative integer. An **unanswered
count is deliberately no cap** — the per-instance floor still bites at submit,
so a blank count never lets a journey finish early. Enforcement lives on the
write path: `appendEntryAt` reads the cap and returns `null` (no write) when the
list is already at it, so a stale form racing the cap is rejected rather than
silently over-filling.

The identification page caps a line below the engine cap when its commodity is
identified once per species: `identifierCapOf` in
[`line-cap.js`](../journeys/linear/features/commodities/animal-identification/line-cap.js)
gives such a line a cap of one record while its count allows any entry.

## 6. Keep the write guards

Two guards protect collection writes. Do not remove them.

1. **Validate the parent index in a nested loop.** The write primitives append
   or splice at whatever path you give them. An out-of-range parent index would
   fabricate a phantom parent instance. The nested identifier loop's remove
   handler checks `Number.isInteger(index) && index >= 0 && index <
lines.length` before touching the store; copy that guard into any new nested
   controller.
2. **The engine rejects non-integer indices.** `isValidIndex` in
   [`src/server/app/engine/write/pipeline/predicates.js`](../../../engine/write/pipeline/predicates.js) uses `Number.isInteger` because
   `splice(NaN, 1)` coerces to `splice(0, 1)` — a malformed remove URL would
   otherwise destroy the first instance.

## 7. Extend the contract test

[`src/server/app/contract.test.js`](../../../contract.test.js) pins that each page commits exactly
what it declares. Add a case shaped like the matching layout:

1. Assert the loop page's declaration — for the single-page loop,
   `documents.meta.collects` equals `['documents']`; for the batch split, the
   search page's meta collects `['commodityLines']`.
2. Drive the committing handler with a valid payload — the add POST for a
   single-page loop that collects its entry in this service, the GET the upload
   service returns the browser to for the documents loop, or the reconcile save
   for a batch split.
3. If the collection is conditionally scoped, seed the gating answer so it stays
   in scope — otherwise reconcile wipes the fresh write. Always-in-scope groups
   need no seed.
4. Assert the handler committed exactly the declared ids.

## Test support

Build test set-up from the shared helpers, and extend them rather than writing
set-up in the test file.

The controller-test helpers are listed in [Test support](add-a-page.md#test-support), with `useStubbedJourney` as the set-up.

- browser tests:
  [`fit/journey.js`](../fit/journey.js)
  — journey steps such as `startNotification`, `selectSpecies`,
  `addDocument` and `addTransitCountry`. A step that adds one instance to the
  collection belongs here once two specs need it
- set-up shared only inside one feature: that feature's `test-support.js`

When a second test needs the same set-up, move it into one of these helpers in
the same change and delete every local copy. Importing a sibling feature's test
helper is fine.

## Logging

What to log, and where, is under "Logging" in [`architecture.md`](../../../docs/architecture.md).

## Hard limit

A member's `applyTo` gate reads values at the same identity level, or fans
a shallower gate down onto its own instances via the gatedParentGroup. It
cannot read a value in a sibling frame at the same depth. A field gated on
another value in the _same_ enclosing instance (for example a per-unit field
gated on a per-unit sibling) is expressible; a field gated across unrelated
frames is not. See [limits.md](limits.md).
