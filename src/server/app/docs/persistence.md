# Persistence

The engine depends on two abstract ports. Implementations live under services and
are injected at boot.

## Records port

[`src/server/app/engine/persistence/records.js`](../engine/persistence/records.js)
defines lifecycle constants and delegates these operations to a configured adapter:

- create, load, list and has
- replace fulfilment
- submit, amend and cancel amend
- copy and soft delete — copy returns a copy of the notification's submitted
  version: the snapshot taken when an amendment opened, or the notification's
  own answers otherwise. Each adapter proves this post-condition for itself.
- clear for test support

[`src/server/app/services/persistence/records/index.js`](../services/persistence/records/index.js)
selects the stub or real implementation. Both expose the same operation names.

The real adapter leaves the reference number to the backend: create posts an
empty notification and returns the notification the backend created. list
reads the dashboard's display fields from `/notifications`; load reads one
notification's fulfilments from `/notifications/{ref}/fulfilments`.

Canonical fulfilment is the durable answer source. Writes replace a whole evaluated
and purged snapshot. Reads rebuild projected answers, scope and status, so derived
state is not stored, apart from `answersDifferFromSubmitted`. The loaded journey carries
whether an amendment's notification answers differ from the submitted version,
always yes or no. Both adapters read a stored flag: the real one from the backend, the stub from its own journey record, which it keeps as the backend does.

## Session port

[`src/server/app/engine/persistence/session.js`](../engine/persistence/session.js)
delegates known journey ids, flow-only answers and the
reviewed token — the concurrency token this browser last rendered an editable
review at, which the declaration requires before it will show or submit. It also
holds the configured cookie names used by `registerJourneyCookie()`.

The live-animals journey supplies these names in its
[`config.js`](../sets/live-animals/journeys/linear/config.js):

```js
{
  knownJourneys: 'liveAnimalsKnownJourneys',
  flowOnlyAnswers: 'liveAnimalsFlowOnlyAnswers',
  addressHandshakeTokens: 'liveAnimalsAddressHandshakeTokens',
  addedAddressBanner: 'liveAnimalsAddedAddressBanner',
  reviewedConcurrencyTokens: 'liveAnimalsReviewedConcurrencyTokens'
}
```

Session-port state (known journeys, flow-only answers and reviewed tokens) is
keyed by journey id. It does not replace the canonical record, and it holds no
record of how a notification was started or of the trader's progress through the
journey.

The address handshake's two cookies bypass the session port and are set with
`h.state` in both modes. The token cookie holds a map keyed by fulfilment id.
The added-address banner cookie holds only the added address's name.

In stub mode each journey cookie is its own cookie, scoped to the set's mount,
so one set's dashboard never sees another set's drafts. In real mode the same
values are keys in the one server-wide session cookie, and each set's distinct
cookie names keep them apart.

The cookie names are read through per-set accessors rather than one module
constant, because two sets in one process need two sets of names and a shared
object would let the second registration rename the first set's cookies. The
accessors return the default names until a set is configured, and the session
port throws. `registerJourneyCookie` refuses to run before `configureSession`
(`engine/journey.js`), so a set never registers cookies under the default names.

## Lifecycle and request memoisation

[`src/server/app/engine/journey.js`](../engine/journey.js) connects a request to one
journey record. It memoises loads on `request.app`, tracks known journey ids and
implements create, amend, cancel-amend, copy and soft-delete orchestration.

Viewing and amending a notification load it from the records port and add it to
the session's known journey ids, so a notification submitted in an earlier browser
session can be amended from the dashboard. Copying loads the source
notification (`records.load`), then replaces the copy's answers with the
carried subset of the source's before registering the new copy's id, not the
original's. A failed carried-answers write puts the request's journey memo
back to the source, soft-deletes the copy and rethrows, leaving no copy
behind. Cancel-amend and soft-delete act only on known journey ids.

A save replaces the memo with the result it returns, so the next save in the
same request sends the concurrency token the backend returned.

[`src/server/app/engine/read.js`](../engine/read.js) separately memoises the assembled
request view so controllers in one request do not repeat evaluation or IO.

## Notification projections

The real records adapter writes canonical fulfilment first, then derives backend
notification projections through
[`src/server/app/services/persistence/records/notification-mapper/`](../services/persistence/records/notification-mapper/).
The projections are downstream views, not resume sources. The stub adapter
derives the notification projection of the saved fulfilment and of the
submitted snapshot on each save while amending, to work out `answersDifferFromSubmitted`. It does not do this on read.

A commodity line is one CN code with one species and its own counts and nested
identifier records. The backend commodity is one complement per CN code, holding
a species array. The mapper groups the lines by CN code and sums the counts up
to the complement totals. Each total is the exact sum of the answered counts,
sent as digit text, and a commodity none of whose lines answers a count sends no
total. The per-species counts stay the raw string answers.

Every records call carries the signed-in organisation in
`Trade-Imports-Organisation-Id`. The backend stores it as the owner on create and
answers another organisation's notification as not found (403 on the fulfilments
read, which the adapter treats as not found).

Every notification carries a category, which is the id of the set that created
it. Create and list send the active set's id as the category. The fulfilments
read returns the stored category, and the real adapter answers a notification
whose category is not the active set's as not found, logging one warn line with
the organisation id, the stored category and the requesting set. The backend
returns `live-animals` for a record that holds none. In stub mode the store is
keyed by set, so a draft of one set is not found in the other.

A replace-fulfilment write sends the signed-in actor beside the notification,
because the backend uses the actor's organisation to resolve referenced parties
onto the edit event.

The stub adapter refuses a missing concurrency token as a bad request before it
compares tokens, because `Number(null)` is 0 and would match a fresh journey's
token.

GBN-AG's `TradeCountry` carries an ISO 3166-1 alpha-2 code, so a territory the
destination and transit selects offer must leave as its country. The identification
page stores the ISO code, so persistence carries it through without a reverse
lookup.

## Boot wiring

Each set's gateway —
[`routes-live-animals.js`](../routes-live-animals.js) and
[`routes-germinal-products.js`](../routes-germinal-products.js), which
[`routes.js`](../routes.js) re-exports — passes the mode-selected records and
session adapters to `configureRecords()` and `configureSession()` under its own
set id, then registers the configured journey cookie names before adding routes.

In a set's context, a records call before `configureRecords()` has run throws
`records not configured — call configureRecords() at boot`. With no set
context, `currentSetId()` throws `No set context — …`, followed by whether no
set is mounted or which sets are.
