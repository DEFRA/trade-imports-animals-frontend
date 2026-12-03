# How to add a feature group and task row

Use this recipe when several new pages form one user task and must appear as one
entry on the hub.

The code uses three separate terms:

- a **feature group** is a nested folder under `journeys/linear/features/` that owns related
  pages, copy and persistence bindings
- a **flow section** is an entry in `journeys/linear/flow/flow.js`; it places its pages
  in the journey's one page order, which is where Save and continue goes
- a **task row** is an entry in `journeys/linear/flow/task-rows.js`; it is the item shown on the
  hub and it drives submit readiness. It decides nothing about where Save and
  continue goes

This recipe creates all three. Do not call the hub entry a section in code.

Run every command from the frontend repo root. All other paths in this recipe
are relative to
`src/server/app/sets/live-animals/`.

## Read these files first

Transport is the current multi-page feature-group example:

- [`obligations/sections/transport.js`](../obligations/sections/transport.js)
- [`journeys/linear/features/transport/page.js`](../journeys/linear/features/transport/page.js)
- [`journeys/linear/features/transport/evaluation.js`](../journeys/linear/features/transport/evaluation.js)
- [`journeys/linear/features/transport/copy/copy.en.js`](../journeys/linear/features/transport/copy/copy.en.js)
- [`journeys/linear/features/transport/copy/copy.cy.js`](../journeys/linear/features/transport/copy/copy.cy.js)
- [`journeys/linear/features/transport/copy/copy.test.js`](../journeys/linear/features/transport/copy/copy.test.js)
- [`shared/transport-pages/port-of-entry/controller.js`](../../../shared/transport-pages/port-of-entry/controller.js), bound by [`journeys/linear/features/transport/port-of-entry/port-of-entry.controller.js`](../journeys/linear/features/transport/port-of-entry/port-of-entry.controller.js)
- [`shared/transport-pages/port-of-entry/port-of-entry.njk`](../../../shared/transport-pages/port-of-entry/port-of-entry.njk)
- [`journeys/linear/features/transport/fit/arrival-transit.fit.spec.js`](../journeys/linear/features/transport/fit/arrival-transit.fit.spec.js)
- [`journeys/linear/features/transport/fit/transporters.fit.spec.js`](../journeys/linear/features/transport/fit/transporters.fit.spec.js)

Trace its registration through:

- [`journeys/linear/features/index.js`](../journeys/linear/features/index.js)
- [`journeys/linear/features/evaluation.js`](../journeys/linear/features/evaluation.js)
- [`journeys/linear/flow/flow.js`](../journeys/linear/flow/flow.js)
- [`journeys/linear/flow/task-rows.js`](../journeys/linear/flow/task-rows.js)
- [`journeys/linear/features/hub/controller.js`](../journeys/linear/features/hub/controller.js)
- [`journeys/linear/features/hub/copy/copy.en.js`](../journeys/linear/features/hub/copy/copy.en.js)
- [`journeys/linear/flow/task-rows.test.js`](../journeys/linear/flow/task-rows.test.js)
- [`journeys/linear/features/hub/hub.fit.spec.js`](../journeys/linear/features/hub/hub.fit.spec.js)
- [`journeys/linear/config.js`](../journeys/linear/config.js)
- [`src/server/app/flow/journey-flow.js`](../../../flow/journey-flow.js)
- [`src/server/app/routes-live-animals.js`](../../../routes-live-animals.js) —
  this set's gateway; [`routes.js`](../../../routes.js) only re-exports it

The transport flow section has five pages. The hub does not render that
section directly. It renders three task rows: arrival details, transit
countries and transporter. For a new feature group that needs one hub entry,
put all of its pages in one new task row.

## 1. Define the user task and its data

Choose stable ids before writing code:

- feature-group folder name
- flow-section id
- task-row id
- one page id and slug per page
- obligation names and UUIDs

Decide which page owns each obligation. One obligation has one page owner. If a
later page only edits data owned by an earlier collection page, it uses
`collects: []`.

Add the obligations to the matching file under
`obligations/sections/`. Re-export them and add them to the array in
[`obligations/index.js`](../obligations/index.js).
Use `applyTo` helpers when answers gate later fields or branches.

Keep obligations and domain code copy-free. Do not put titles, labels, hints,
options, route names or template choices in the model. The feature owns display
copy and the controller owns validation.

Run:

```bash
npm run test:live-animals
```

The fulfilment registry reports each new leaf as owned by no feature. Model
coverage may report ids, names, group paths or gate dependencies first. Fix the
model errors, then continue.

## 2. Create the feature group and bindings

Create this shape:

```text
journeys/linear/features/<group>/
├── copy/
│   ├── copy.cy.js
│   ├── copy.en.js
│   └── copy.test.js
├── fit/
│   ├── <first-page>.fit.spec.js
│   └── <second-page>.fit.spec.js
├── <first-page>/
│   ├── <first-page>.controller.js
│   ├── <first-page>.controller.test.js
│   └── <first-page>.njk
├── <second-page>/
│   ├── <second-page>.controller.js
│   ├── <second-page>.controller.test.js
│   └── <second-page>.njk
├── evaluation.js
└── page.js
```

Keep every `{ id, slug, maturity }` object in the import-free `page.js`
([features.md](features.md#page-maturity) says how `maturity` is set). Put all
group-owned English and Welsh copy in the shared `copy/` folder, namespaced by
page. Keep the two locale bundles the same shape.

In `evaluation.js`, use `feature('<group>', [...])` and bind every leaf with
`scalar()` or `grouped()`. Import the bundle in
[`journeys/linear/features/evaluation.js`](../journeys/linear/features/evaluation.js) and add it to
`featureEvaluationBindings`.

Run `npm run test:live-animals`. The fulfilment-registry error should be gone. Tests
that build dispatch now report each new obligation as collected by no page. Step 3
satisfies dispatch.

## 3. Build each page in journey order

Follow [add-a-page.md](add-a-page.md) for each page. Each controller exports:

- `meta: { ...page, collects: [...] }`
- GET and POST handlers
- `routes`, normally from `kit.pageRoutes(page, { get, post })`

GET reads once through `state.get()`. POST validates raw input and, on error,
returns 400 with the raw values and logs nothing for a user's own field errors
(a refusal that is not the user's input error logs once through `kit.logRefusal`
with the journey id); on success it commits cleaned values and redirects through
`kit.nextTarget()`.
Wrap every persistence write in `kit.recoverableSave(request, …)`, which logs a
marked failure once, and return the same form with status 500 for it.

Use `scope.has()` for conditional fields. Do not render, validate or commit a
field that is out of scope. Let the evaluator purge a value when its obligation
leaves scope.

Add each `.njk` view, including the shared error summary and save actions. Keep
input names, ids and error keys aligned for error-summary focus.

Run `npm run test:live-animals`. At this point copy checks can fail:

- `src/server/app/copy-convention.test.js` requires a complete `copy/` folder for a feature
  with templates
- `src/server/app/copy-parity.test.js` requires equal English and Welsh bundle shapes

Complete both bundles and the group copy test before continuing.

## 4. Register every controller and route

Import every controller namespace in
[`journeys/linear/features/index.js`](../journeys/linear/features/index.js).

- Add every controller `meta` to `dispatchPages`, including pages with
  `collects: []`.
- Spread every controller's `routes` into `allRoutes`.

Run `npm run test:live-animals`. `buildDispatch` should pass. If it reports an
uncovered obligation, correct the owning page's `collects`. If it reports two
owners, remove the duplicate claim.

Add one valid POST case per collecting controller to
[`src/server/app/contract.test.js`](../../../contract.test.js). Each case supplies a valid payload
and any scope seed, and must commit exactly its `meta.collects`.

The contract cases are manually listed. A missing new controller does not make
the test fail. Treat adding each case as required work.
Run `npm test` to exercise the L1 contract table.

## 5. Add the flow section

Import every page identity into [`journeys/linear/flow/flow.js`](../journeys/linear/flow/flow.js). Add one entry
to `sections`:

```js
{
  id: '<section-id>',
  pages: [firstPage, secondPage]
}
```

The array order is journey order and Overview's group order. Save and continue
goes to the next page that applies, from every start; nothing returns to the hub.
The section's place among
other sections also controls strictly-earlier continue prerequisites.

Normal page and section gates are derived from `meta.collects`, in-scope
obligations and earlier continue prerequisites. Add an authored `gate` only for
a flow fact that those rules cannot express. Add focused navigation and gate
tests for every conditional page or branch.

A new question page's place in Save and continue's order is its place in the section's
`pages` array, and its Back link comes from `kit.trailBackLink()`: no other file lists it.
See [`journey-flow-and-gates.md`](journey-flow-and-gates.md), "Entry guard and the Back
link".

## 6. Add one task row and wire it to the hub

Import the page identities in [`journeys/linear/flow/task-rows.js`](../journeys/linear/flow/task-rows.js) and
add one row:

```js
{ id: '<task-row-id>', pages: [firstPage, secondPage] }
```

The row status defaults to the union of those pages' `collects`. Use `parts`
only when the row needs a collection facet. Use `conditional: true` only when
the hub must hide a Not applicable row. Use `applies` only when the row's parts
cannot express its applicability — it makes the row read Not applicable
whatever the parts roll up to. Use `extraAnswerGiven` only when the row owes
an answer no part key can reach — a leaf nested inside a collection, such as
an animal's permanent address — it holds the row at In progress rather than
Completed whatever the parts roll up to. See
[`journey-flow-and-gates.md`](journey-flow-and-gates.md), "Task rows".

The hub lists a task row under the section that holds its first page, so there is no group list to edit.
Add the row title to both hub copy bundles. Hub task rows carry no hint:
The hub keeps to one-line rows and "Consignment addresses" is
the one hinted row, guarded by
[`journeys/linear/features/hub/copy/copy.test.js`](../journeys/linear/features/hub/copy/copy.test.js).
Add a new numbered hub
group only when the design requires a new heading; if so, add its caption to
both locale bundles too.

Update:

- [`journeys/linear/flow/task-rows.test.js`](../journeys/linear/flow/task-rows.test.js) for Not yet started, In
  progress, Completed, Optional or Not applicable states, and the row's first
  entry page
- [`journeys/linear/features/hub/copy/copy.test.js`](../journeys/linear/features/hub/copy/copy.test.js) for
  group copy, row copy, position, link and status
- [`journeys/linear/features/hub/hub.fit.spec.js`](../journeys/linear/features/hub/hub.fit.spec.js) for the
  visible task row, its link and its completed state

Every task row participates in `readyForCheckYourAnswers`. A mandatory new row
therefore holds the notification back from submission until it is complete —
the hub still offers the review, and the declaration refuses the review's
Continue.
Prove both the incomplete and complete states in
`journeys/linear/flow/task-rows.test.js`.

### Check the journey registration

[`journeys/linear/config.js`](../journeys/linear/config.js) contains the template
prefix, shared layout name and three session cookie names. A new feature group,
flow section or task row does not add a config entry.

This set's gateway,
[`src/server/app/routes-live-animals.js`](../../../routes-live-animals.js) (the
[`routes.js`](../../../routes.js) barrel only re-exports it), already imports the
journey's `sections`, `taskRows`, its entry page, the platform's `rowStatus`, `insTypeQuestionUrl`,
`FLOW_ONLY_KEYS`, `entryGuardTarget` and `LAYOUT`. It passes them to
[`configureJourneyFlow()`](../../../flow/journey-flow.js). Because it injects the
whole exported arrays, adding a section or task row to the existing modules needs no
new L1 import or configure call.

Registration work for the feature group is therefore limited to:

1. add controllers to `dispatchPages` and `allRoutes`
2. add its binding bundle to `featureEvaluationBindings`
3. add page identities to `sections` and `taskRows`
4. add task-row ids and copy to the hub

Change `journeys/linear/config.js` or the `configureJourneyFlow()` call only when
the journey's template identity, cookie identity or injected policy surface itself
changes.

## 7. Add check-answers output

Add a section or cards for the feature under
[`journeys/linear/features/check-answers/view-model/`](../journeys/linear/features/check-answers/view-model/index.js).
Add English and Welsh headings and row labels to the check-answers copy
bundles. A value label that the feature's own page already shows is read from
that feature's label function, never copied into the check-answers copy. Value
labels only the review shows go in the check-answers copy bundles.

A section id carries a suffix (`documents-section`) where a card owns the bare
id the error summary links to.

The card heading carries the Change link for the answers inside the card.
The exceptions carry their own link: the first row of each species block, each
species block's Identification details, and the transit countries row in the
Arrival details card. The Consignment addresses
card's Permanent address group carries none: the card's header Change link
changes it. Each
new card needs one `changeAction(changeContext, <page>.slug, copy.hidden.cards.<cardId>)`, where `changeContext` is the review's `{ journeyId, changeLinkTrail }`,
wrapped in `editableActions({ readOnly, actions })`, plus a `hidden.cards.<cardId>` leaf
in BOTH check-answers copy bundles — `copy.en.js` and `copy.cy.js`. Without that
leaf the fit assertion "one Change link per card, named for its card, in card
order, and none on a row of a new notification"
([`check-answers.fit.spec.js`](../journeys/linear/features/check-answers/check-answers.fit.spec.js))
fails. A section with one card per collection entry has no `hidden.cards.<cardId>`
leaf: each card's hidden suffix is built from its own title, as `copy.hidden.document(n)`
does in
[`shared/review-page/cards/documents.js`](../../../shared/review-page/cards/documents.js).
Use `scope` to omit out-of-scope rows. Extend
[`journeys/linear/features/check-answers/check-answers.fit.spec.js`](../journeys/linear/features/check-answers/check-answers.fit.spec.js)
for every value, and for the card's one Change target.

## 8. Update downstream persistence when applicable

Feature bindings always write canonical fulfilment. If the backend notification
has homes for the new values, add them to the matching modules under
[`src/server/app/services/persistence/records/notification-mapper/`](../../../services/persistence/records/notification-mapper/index.js)
and extend
[`src/server/app/services/persistence/records/notification-mapper/notification-mapper.test.js`](../../../services/persistence/records/notification-mapper/notification-mapper.test.js).

Check Mapper A and Mapper B separately. If a backend shape has no field home,
keep the value out of that projection and add an explicit omission assertion.
Do not invent fields.

## 9. Register client JavaScript when needed

If any page needs JavaScript, use a component in
`src/client/javascripts/components/` registered in `application.js`, or a
feature entry: [add-a-page.md section 8](add-a-page.md#8-register-client-javascript-when-needed)
holds the steps for the component route.

For the feature entry route:

1. Add a client entry module, following
   [`shared/documents-page/client/index.js`](../../../shared/documents-page/client/index.js).
2. Add a named `entry` in the repo-root `webpack.config.js`.
3. Load it from the relevant template with `getAssetPath('<entry>.js')`,
   following
   [`shared/documents-page/template.njk`](../../../shared/documents-page/template.njk).

Without the webpack entry, the HTML works but the bundle URL returns a silent 404.

## 10. Add unit tests

Add a controller test next to every controller. Cover GET prefill, each
validation rule, raw values on error, cleaned committed values, conditional
scope, redirects, marked recoverable failures and unexpected errors.

Add focused tests for bindings, model gates, flow order, branch skipping,
task-row status, hub rendering, check-answers rows and notification mapping.

## Test support

Build test set-up from the shared helpers, and extend them rather than writing
set-up in the test file.

The controller-test helpers are listed in [Test support](add-a-page.md#test-support), with `useStubbedJourney` as the set-up.

- browser tests:
  [`fit/live-animals-journey.js`](../../../../../../fit/live-animals-journey.js)
  — journey steps such as `startNotification`, `answerOriginEntry`,
  `selectSpecies`, `chooseTypeAheadOption` and `choosePortOfEntry`. A new
  section adds its own `answer<Section>` step here and to
  `completeAnswerSections`
- set-up shared only inside one feature group: that group's `test-support.js`,
  as in
  [`journeys/linear/features/declaration/test-support.js`](../journeys/linear/features/declaration/test-support.js)

When a second test needs the same set-up, move it into one of these helpers in
the same change and delete every local copy. Importing a sibling feature's test
helper is fine.

## Logging

What to log, and where, is under "Logging" in [`architecture.md`](../../../docs/architecture.md).

## Playwright feature test

Put the co-located specs in `journeys/linear/features/<group>/fit/`, following
[`journeys/linear/features/transport/fit/arrival-transit.fit.spec.js`](../journeys/linear/features/transport/fit/arrival-transit.fit.spec.js)
and
[`journeys/linear/features/transport/fit/transporters.fit.spec.js`](../journeys/linear/features/transport/fit/transporters.fit.spec.js).

Keep tests independent. Each test starts its own notification. Do not create
page objects. Use raw role, label and visible-copy locators. Use Playwright
locator assertions and auto-waiting. Use `expect.poll` for non-locator state.
Do not sleep.

Cover the complete task:

- the hub row, initial status and first-page link
- the Overview row reaching the group's first page
- Save and continue carrying on through every page of the group into the next page
  of the journey
- each page's persisted values after reload
- each validation rule in its own test
- preservation of all entered values on error
- every error-summary link moving focus to the right control
- each conditional branch, skipped page and out-of-scope value purge
- Back returning to where the trader came from, Save and return to overview, Cancel
  and Change navigation
- the same controls while amending as on a draft
- the completed hub-row status
- all check-answers values and Change targets

## Accessibility test

Add axe coverage for every new page in both states:

- initial render
- validation error state after the error summary appears

Call `expectNoSeriousOrCriticalViolations(page, subject)` from
[`fit/live-animals-journey.js`](../../../../../../fit/live-animals-journey.js).
Do not build `AxeBuilder` in a spec.

Add or extend the hub axe test when the new row or a new group heading changes
the hub state.

Every page in the set calls that one helper, for example
[`arrival-transit.fit.spec.js`](../journeys/linear/features/transport/fit/arrival-transit.fit.spec.js)
and
[`transporters.fit.spec.js`](../journeys/linear/features/transport/fit/transporters.fit.spec.js).
One helper keeps the tag list and the impact threshold identical on every page,
so a page cannot quietly be checked against a narrower set of rules than the
first. Its tags are `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`:
axe-core tags a rule by the WCAG version that introduced it, so a rule
reachable only through the 2.1 or 2.2 tags would never run on the two WCAG 2.0
tags alone. It fails on every `serious` or `critical` violation and filters the
two proved govuk-frontend false positives:

- govuk-frontend's conditional reveal puts `aria-expanded` on a radio or
  checkbox, which axe reports as `aria-allowed-attr`.
- govuk-frontend's file upload button shows its status text and its "Choose
  file" pseudo-button as separate blocks with no space between them. axe 4.14
  reads them as one word ("No file chosenChoose file") and reports
  `label-content-name-mismatch`, though the browser's accessible name holds
  the visible text.

## 11. Run every check

```bash
npm run test:live-animals
npm test
PORT=3050 npm run test:fit:features
npm run lint
```

Green means every command exits with code 0, Vitest has no failed tests,
Playwright has no failed specs, the new hub row reaches its first page, and
lint has no errors.
