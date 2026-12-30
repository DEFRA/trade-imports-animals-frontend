# Collection cardinality

The model and engine enforce two kinds of collection limits.

## Manifest invariants

A group obligation can declare rules in `requires`. The generic queries in
[`src/server/app/model/obligations/state-queries.js`](../model/obligations/state-queries.js)
support:

- `minEntries` — a minimum number of group records
- `maxEntries` — a maximum number of group records
- `anyOfIds` — at least one listed in-scope leaf is filled per instance
- `allOrNothingOfIds` — a scalar block is either empty or complete
- `fulfilmentIndexCountAtLeast` — a parent holds at least as many nested records as a declared count

`groupInvariantErrors()` emits structured errors only while the group is in scope.
Status and submit-readiness calculations consume those errors.

## The empty-collection floor

A group whose `requires` carries `minEntries` or `anyOfIds` also carries an
empty-collection floor: with no records saved under a parent, the collection is
not satisfied.

A leaf the floor reads through `admitsValue` must expose `metadata.values`, which
the allowlist, pair-allowlist and complement shapes define. A pair-gated leaf is
judged from both its gate obligation's and its paired obligation's stored values
at the parent's index — the horse name, listed per `[commodity code, species]`
pair, is judged that way. A leaf gated by any other shape (equals, present,
includes, branched), or by a gate fanned onto some other group, cannot be judged
from the parent's stored values, so the floor keeps asking for a record rather
than going vacuous. Going vacuous would report an empty collection satisfied and
leave the notification submittable.

## The per-parent record count

`requires.fulfilmentIndexCountAtLeast` holds `{ fieldId, errorCode,
applyToParent }`. A parent whose `fieldId` answer is a count needs at least that
many records under it; more records than the count still pass. A blank count is
skipped. `applyToParent` is an INDEXED, DEPTH-1 gate over a parent-level
obligation, read at each parent's index: a parent the gate does not name owes no
count, and with no `applyToParent` every parent is counted. The
`animalIdentifiers` group is the exemplar: each commodity line owes a
record per declared animal unless its commodity is identified once per species.
The set's [`services.md`](../sets/live-animals/docs/services.md) owns that rule.

## Value-linked append caps

[`src/server/app/engine/evaluate/cardinality.js`](../engine/evaluate/cardinality.js)
implements `collectionCapAt(answers, collectionPath)`. The declaration map in
[`src/server/app/bridge/obligation-source.js`](../bridge/obligation-source.js)
links a collection name to a sibling count field.

The function returns a non-negative integer cap, or `null` when the collection has
no declared link, the count is blank or the value is not a non-negative integer.
The append write path rejects another entry when the current length has reached the
cap.

## Why both checks exist

Manifest `requires` rules determine completeness and defend loaded data. A
value-linked cap controls whether a write may add another nested record. A journey
can use either or both, depending on its model.
