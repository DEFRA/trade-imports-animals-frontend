# How to add a field

Use this recipe for a scalar field on an existing page. For a field inside a
repeatable group, also follow [add-a-collection.md](add-a-collection.md).

Run every command from the frontend repo root. All other paths in this recipe
are relative to
`src/server/app/sets/live-animals/`.

## Read these files first

Use the origin feature as the main example. It has several fields, conditional
scope, service-backed options, validation, persistence and check-answers rows.

- [`obligations/sections/origin.js`](../obligations/sections/origin.js)
- [`journeys/linear/features/origin/evaluation.js`](../journeys/linear/features/origin/evaluation.js)
- [`journeys/linear/features/origin/controller.js`](../journeys/linear/features/origin/controller.js)
- [`journeys/linear/features/origin/template.njk`](../journeys/linear/features/origin/template.njk)
- [`journeys/linear/features/origin/copy/copy.en.js`](../journeys/linear/features/origin/copy/copy.en.js)
- [`journeys/linear/features/origin/copy/copy.cy.js`](../journeys/linear/features/origin/copy/copy.cy.js)
- [`journeys/linear/features/origin/controller.test.js`](../journeys/linear/features/origin/controller.test.js)
- [`journeys/linear/features/origin/origin.fit.spec.js`](../journeys/linear/features/origin/origin.fit.spec.js)
- [`journeys/linear/features/check-answers/view-model/cards/consignment/origin-of-import.js`](../journeys/linear/features/check-answers/view-model/cards/consignment/origin-of-import.js)
- [`src/server/app/services/persistence/records/notification-mapper/mapper-a/sections/origin.js`](../../../services/persistence/records/notification-mapper/mapper-a/sections/origin.js)

Read [`journeys/linear/features/cph-number/controller.js`](../journeys/linear/features/cph-number/controller.js)
and
[`journeys/linear/features/cph-number/cph-number.fit.spec.js`](../journeys/linear/features/cph-number/cph-number.fit.spec.js)
when the field normalises input before it saves.

## 1. Add the obligation and run the focused tests

Add the obligation to the matching file under `obligations/sections/`.
Give it:

- a new UUID `id`
- a path-safe `name` with no `.`, `[` or `]`
- `status: 'mandatory'` or `status: 'optional'`, unless an `applyTo` helper
  supplies the status

Use `within` for a collection member. Use a helper from
[`src/server/app/model/obligations/helpers/index.js`](../../../model/obligations/helpers/index.js)
when another answer controls scope or mandate. The helper metadata must name
its dependency.

Import and export the object in
[`obligations/index.js`](../obligations/index.js), then
add it to the `obligations` array.

Add it to exactly one of `carriedOnCopy` (the answers "Copy as new" keeps)
or `givenAgainOnCopy` (the answers it clears), in the same file. The design
for copying a notification decides which list, field by field: ask for it
when the ticket does not say. An obligation on neither list, or on both,
[`obligations/coverage.test.js`](../obligations/coverage.test.js) fails.
An obligation on `carriedOnCopy` also goes on `obligationNamesKeptOnCopy` in
[`engine/test-support.js`](../../../engine/test-support.js), which the copy
unit tests check the carried answers against.

Do not put a label, title, hint, legend, option or other display logic in the
model. Obligations and domain code stay copy-free. Copy belongs to the feature.
[`src/server/app/obligation-purity.js`](../../../obligation-purity.js) enforces this at boot.

Run:

```bash
npm run test:live-animals
```

The Vitest setup registers the manifest and feature bindings before it runs a test.
At this point registration fails because the new leaf has no binding. This is
expected. Continue to step 2. Once registration can finish, the set's model tests
can also report a duplicate UUID, duplicate name, invalid `within` chain or missing
gate dependency.

## 2. Bind the field to canonical persistence

Add the field to the owning feature's `evaluation.js`.

- Use `scalar({ field, obligation })` for a top-level field.
- Use `grouped({ field, obligation, groups })` with the full group path for a
  collection member.
- Add `convert` only when canonical fulfilment needs a different value from the
  cleaned page value.

If this is the feature's first binding file, import its `evaluationBindings`
in [`journeys/linear/features/evaluation.js`](../journeys/linear/features/evaluation.js) and add it to
`featureEvaluationBindings`.

Run `npm run test:live-animals` again. The fulfilment-registry error should be gone.
Tests that build dispatch now report the new obligation as collected by no page.
Step 3 satisfies that check.

## 3. Collect, validate and save the field

Add the obligation name to the owning controller's `meta.collects`. A page
that owns a repeatable collection still names only the root group.

Keep the controller in this order:

1. GET calls `state.get()` once and prefills the field from `answers`.
2. POST reads raw values from `request.payload`.
3. POST validates with the factories from
   [`src/server/app/lib/validate/index.js`](../../../lib/validate/index.js).
4. An invalid POST renders the user's raw values and returns 400.
5. A valid POST commits the cleaned values with `state.commit()`.
6. The redirect uses `kit.nextTarget(request, page, committed.scope)`, the shared
   next-page target: the next page in the journey's one page order that applies,
   ending at check your answers. Save and continue sends the trader to the page
   that asks for a missing required earlier answer; see
   [`journey-flow-and-gates.md`](journey-flow-and-gates.md). A field added to an existing page changes no
   routing. The page's Back link comes from the shared Back rule,
   `kit.trailBackLink(request)`, which reads where the trader came from off the link
   or form.

Build service-backed membership rules inside POST, or through a function that
POST calls. This uses the values primed at boot. Do not freeze a service list in
a module-level schema.

For a conditional field, use `scope.has(fieldName)` to decide whether to render
and validate it. Do not commit a hidden value. The evaluator removes stored
data when the obligation leaves scope.

Wrap the write in `kit.recoverableSave(request, …)`. On a marked persistence
failure it logs the fallback once; render the same values with
`recoverableError: true` and return 500. Let other errors throw. When
validation fails, render the page again with status 400 and log nothing: a user's
own field errors shown back on the form are not logged. A refusal that is not the
user's input error (a state refusal, a bare 400, another service refusing) logs
once through `kit.logRefusal(request, { …details })` with the journey id.

Run `npm run test:live-animals`. `buildDispatch` should now pass. Update the existing
case for this controller in
[`src/server/app/contract.test.js`](../../../contract.test.js): add the field to the valid payload
and seed any answer that puts it in scope. The test expects a valid POST to
commit exactly the committable names in `meta.collects`.

The contract cases are a manual list. A new field on a listed controller often
makes its case fail. A controller that is not listed is not detected
automatically, so add a case rather than relying on a red test.

Run `npm test` after updating the case. `npm run test:live-animals` does not run
this L1 contract test.

## 4. Add copy and markup

Add English and Welsh copy to the feature's `copy/copy.en.js` and
`copy/copy.cy.js`. Keep the same leaf paths and value kinds in both files.
Resolve the bundle with `copyFor({ en, cy })` in the controller.

Render the field with a GOV.UK or MoJ macro in the feature's `.njk` template.
Keep the input name, input id and validation error key the same. This lets the
error-summary link target `#<fieldName>` and move focus to the control.

Update the feature's `copy/copy.test.js`. The automatic convention checks are:

- [`src/server/app/copy-convention.test.js`](../../../copy-convention.test.js), which requires every
  feature with a template to own `copy/copy.en.js`, `copy/copy.cy.js` and
  `copy/copy.test.js`, and requires valid copy leaves
- [`src/server/app/copy-parity.test.js`](../../../copy-parity.test.js), which requires English and
  Welsh bundles to have the same shape

For a field in an existing feature, parity is normally the first copy check to
fail when only one locale changes. Add both locale leaves and update the local
copy test.

## 5. Add the check-answers row

Add the row to the matching card under
[`journeys/linear/features/check-answers/view-model/cards/`](../journeys/linear/features/check-answers/view-model/index.js).
Add its label to both check-answers copy bundles. A value label that the
feature's own page already shows is read from that feature's label function
(for example `meansOfTransportLabel` in the transport feature), never copied
into the check-answers copy. Value labels only the review shows go in the
check-answers copy bundles.

Use `row(key, value)` for a scalar. The card's heading carries the
Change link for every answer inside it, so adding a field to an existing card
needs no action work. The exceptions carry their own link: the first row of each
species block, each species block's Identification details, and the transit
countries row in the Arrival details card. The Consignment addresses card's Permanent address group carries none: the
card's header Change link changes it. Use a service label function when
the stored value is a code. Show a conditional row only while the same
obligation path is in scope.

Extend
[`journeys/linear/features/check-answers/check-answers.fit.spec.js`](../journeys/linear/features/check-answers/check-answers.fit.spec.js)
to cover the displayed value.

## 6. Update downstream persistence when the backend needs the field

The feature binding is always required. The notification mappers are required
only when a backend notification projection has a home for the field.

If it does, update the matching module under
[`src/server/app/services/persistence/records/notification-mapper/`](../../../services/persistence/records/notification-mapper/index.js)
and extend
[`src/server/app/services/persistence/records/notification-mapper/notification-mapper.test.js`](../../../services/persistence/records/notification-mapper/notification-mapper.test.js).
Both Mapper A and Mapper B read canonical fulfilment. Mapper B layers its extra
fields over Mapper A, so check both outputs before choosing the edit.

If the backend has no field home, leave the mapper unchanged and add or update
an explicit omission assertion. Do not invent a payload property.

## 7. Register client JavaScript when the field needs it

Prefer server-rendered controls. If the page needs client JavaScript, use a
component in `src/client/javascripts/components/` registered in `application.js`,
or a feature entry: [add-a-page.md section 8](add-a-page.md#8-register-client-javascript-when-needed)
holds the steps for the component route.

For the feature entry route:

1. Put its entry module under the feature, following
   [`journeys/linear/features/documents/client/index.js`](../journeys/linear/features/documents/client/index.js).
2. Add a named `entry` in the repo-root `webpack.config.js`.
3. Load that entry from the template with `getAssetPath('<entry>.js')`, following
   [`journeys/linear/features/documents/template.njk`](../journeys/linear/features/documents/template.njk).

Without the webpack entry, the template still renders but the bundle returns a 404. The failure is easy to miss.

## 8. Add or extend unit tests

Extend the feature's `controller.test.js`. Cover:

- GET prefill
- every validation branch
- raw input on a 400 response
- cleaned input on a successful commit
- conditional render, validation and purge when relevant
- the marked recoverable-save failure and the 500 response
- unexpected errors still throwing

Add focused model, gate, mapper and check-answers tests when the field changes
those contracts.

## Test support

Build test set-up from the shared helpers, and extend them rather than writing
set-up in the test file.

The controller-test helpers are listed in [Test support](add-a-page.md#test-support), with `useStubbedJourney` as the set-up.

- browser tests:
  [`fit/live-animals-journey.js`](../../../../../../fit/live-animals-journey.js)
  — journey steps such as `startNotification`, `answerOriginEntry`,
  `selectSpecies`, `chooseTypeAheadOption` and `choosePortOfEntry`
- set-up shared only inside one feature: that feature's `test-support.js`, as in
  [`journeys/linear/features/declaration/test-support.js`](../journeys/linear/features/declaration/test-support.js)

When a second test needs the same set-up, move it into one of these helpers in
the same change and delete every local copy. Importing a sibling feature's test
helper is fine.

## Logging

What to log, and where, is under "Logging" in [`architecture.md`](../../../docs/architecture.md).

## Playwright feature test

Keep the spec with the feature. Extend its existing `*.fit.spec.js`. For a
multi-page feature, use `journeys/linear/features/<feature>/fit/<page>.fit.spec.js` as shown by
[`journeys/linear/features/transport/fit/arrival-transit.fit.spec.js`](../journeys/linear/features/transport/fit/arrival-transit.fit.spec.js).
Small single-page features currently keep the spec at the feature root, as
shown by
[`journeys/linear/features/origin/origin.fit.spec.js`](../journeys/linear/features/origin/origin.fit.spec.js).

Keep each test independent. Start a new notification for each test. Do not use
page objects. Use raw Playwright role, label and visible-copy locators. Use
Playwright assertions and locator auto-waiting. Use `expect.poll` for state that
has no locator assertion. Do not add sleeps.

Cover:

- the field's initial render, label, hint and options
- a happy-path save, redirect, reload and persisted value
- each validation rule in its own test
- the raw entered value and the other entered values on error
- the error-summary link moving focus to the field
- conditional show, hide and persisted-value purge when relevant
- the check-answers value and Change link

## Accessibility test

Add an axe test for both page states the field changes:

- initial render
- validation error state, after the inline error and error summary appear

Call `expectNoSeriousOrCriticalViolations(page, subject)` from
[`fit/live-animals-journey.js`](../../../../../../fit/live-animals-journey.js).
It holds the five WCAG tags, fails on any violation with `impact` equal to
`serious` or `critical`, and filters the two proved govuk-frontend false positives.
Do not build `AxeBuilder` in a spec. Use the initial and error-state examples in
[`journeys/linear/features/origin/origin.fit.spec.js`](../journeys/linear/features/origin/origin.fit.spec.js).

## 9. Run every check

```bash
npm run test:live-animals
npm test
PORT=3050 npm run test:fit:features
npm run lint
```

Green means every command exits with code 0, Vitest reports no failed tests,
Playwright reports no failed specs, and lint reports no errors. Check the page
in both initial and error states before finishing.
