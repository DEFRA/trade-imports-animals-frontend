# Testing the live-animals set and journey

## Set-focused Vitest run

`npm run test:live-animals` runs Vitest under
`src/server/app/sets/live-animals` without coverage. It covers obligation-set tests,
controllers, copy, bindings, flow policy and journey behaviour.

It does not run L1 or L2 tests. Run `npm test` for route composition, dispatch,
fulfilment-registry, copy-convention and controller contract checks.

The arrival date at the port of entry must fall in a window around today, so a
fixed arrival date passes only for a few months. A test that validates the
arrival date in `completeDraft()` or `completeDraftWithLines()` calls
`useFixtureToday(FIXTURE_TODAY)`: the helper from `engine/test-support.js` sets
the clock to the date passed, and `FIXTURE_TODAY` from
`journeys/linear/test-support.js` is the day those answers are dated for. A test
that needs another date
computes it from the clock, as `arrivalWindow()` does. The browser tests and
the Lighthouse seed (`scripts/lighthouse/seed-notification.js`) run against
the real clock, so they send an arrival date a month from today
(`ARRIVAL_DATE_IN_WINDOW` in `fit/live-animals-journey.js`).

## Feature browser tests

`PORT=3050 npm run test:fit:features` builds the frontend and runs co-located
`*.fit.spec.js` (frontend integration test — see
[Browser-test projects](../../../docs/testing.md#browser-test-projects))
files under `src/server/app/sets/live-animals/journeys/linear/features`.

Each feature test starts its own notification. Use Playwright role, label and
visible-copy locators, locator assertions and auto-waiting. Do not use sleeps or a
page-object layer.

Every changed page needs happy-path and validation coverage. Axe checks cover the
initial page and its validation-error state, failing on serious or critical WCAG 2 A
or AA violations.

`setUploadFile` hands the file to the input with a 60 second action timeout.
`test.slow()` does not extend one action's own deadline. An oversize-file test
has to send a file genuinely over the cap, because the page reads the limit
once at load. Writing a file that large through the browser can outlast the
default deadline when every worker runs at once.

## Whole-journey browser tests

`npm run test:fit:journeys` runs the `journeys` Playwright project in this set's `fit/` folder. Its
live-animals helper uses
[`src/server/app/sets/live-animals/journeys/linear/flow/fixtures/happy-path.json`](../journeys/linear/flow/fixtures/happy-path.json).

## Browser-test drivers

`fit/journey.js` is the one set of drivers the browser tests share.

- `selectSpecies` takes a stored-line shape and ticks the box, inside the
  group for its commodity code, named by the label the page offers that
  species under. A species can sit under several codes (`Gallus gallus` is
  under `01051111` and `01059400`), so the code is part of the choice and the
  result order never decides it.
- The shared species rows (`BOS_TAURUS_ROW`, `FELIS_CATUS_ROW` and so on) live in
  `features/commodities/search/test-support.js`, carrying the Latin name
  and the common name the stub serves; `fit/journey.js` imports and
  re-exports them under their own `_ROW` names. Specs import them rather than
  declaring their own. The spelled-out label for each row lives beside them in
  `test-support.js`, for a driver or a spec that holds a row and needs its label.
- `openCommoditySearch` and `openCommodityDetails` take a notification from the
  start to the commodity search page and to the commodity details page.
- Country of origin, port of entry and the other type-aheads enhance a native
  `<select>`. The drivers ask the element what it is after `DOMContentLoaded`,
  so they work with or without JavaScript.
- The commodity search drivers work with or without JavaScript too. The results
  the script swaps in are the server's own, so every tick box, group and Remove
  keeps its accessible name. `tickSpecies` ticks a result that is already on
  screen, for a spec that types rather than pressing Search.
- The driver for the arrival date computes a date inside the moving arrival
  window, and spells the display format out rather than calling
  `formatDisplayDate`, so a format regression fails the assertion instead of
  moving expectation and actual together.
- `startNotification` enters through the set's own base rather than `/`, so the
  driver does not depend on live-animals being the default set. The root
  redirect is covered by the service-navigation spec.
- Origin is the entry page. The entry guard holds a notification there until it
  is answered, so reaching the hub means answering it.
- The animal count is save-blocking, so a driver that reaches past commodity
  details fills it.
- The means of transport is save-blocking, so a driver that reaches past
  arrival details chooses one.
- Ferrets are identified by microchip in law, so a chip number on its own is
  enough to save a ferret.

These steps are shared because two or more tests use them:

- `measureReferenceElement` reads computed properties of an element made only
  from GOV.UK classes and inline styles, then removes it.
- `govukColourOf` reads a GOV.UK colour token through it.
- `govukVisuallyHiddenStyleOf` reads the values GOV.UK gives hidden text.
- `govukPrimaryButtonStyleOf` reads the background colour GOV.UK gives its
  primary button.
- `expectStyle` asserts a set of CSS properties on an element.
- `errorSummary` finds the page's error summary by its alert role.
- `errorSummaryLinks` finds the error summary's links, narrowed to one named
  link when a name is passed, and matches the whole accessible name when
  given `{ exact: true }`. It serves both a click on one link and an
  assertion over the whole list.
- `expectCaptionAboveHeading` proves a section caption sits above the level 1
  heading.
- `postJourneyFormToDeclaration` sends the page's journey form to the
  declaration with the fields a test chooses, and every other field as the
  page rendered it, the concurrency token included.
- `documentNamed` builds a document entry with a chosen reference and file
  name. The stub uploader rejects a file name holding "virus" and never
  settles one holding "never-scans". `INFECTED_DOCUMENT_FILE_NAME` and
  `STILL_SCANNING_DOCUMENT_FILE_NAME` hold the two file names. The stub also
  refuses a file named with "oversize", "too-big" or "toobig" as too large,
  because the browser refuses a real oversize file before it is posted. Its
  route accepts bodies up to 64 MB, above the file cap, so an oversize file
  reaches the handler and is answered as cdp-uploader answers it.
- `reviewCardFor` finds the review's summary card as the region named by its title; a card's error message is found inside it with `getByText`.
- `expectMainImportReasonAndAdditionalDetailsNamed` proves the refused review
  names the main import reason and additional details cards, in the error
  summary and on each card.
- `expectDraftReviewEndsWithContinue` proves a draft review ends with Continue
  alone, its Delete sitting in the header. `notificationReferenceHeading`
  finds the reference heading that heads a notification's view, and
  `expectDraftReview` proves the page is a draft review: that heading, the Draft
  tag and a foot that ends with Continue. `reviewFootControls` lists the buttons
  and links of the review's last form, `formControls` those of any form, and
  `viewHeaderTag` finds the header's status tag by its text.

When a second test needs a local step, move it to
`fit/journey.js` in the same change and delete every local copy.
A step only one test uses stays in its spec.

## Type-ahead style tests

The type-ahead style tests (typography, focus indicator, error border) compare
the enhanced input with a plain GOV.UK input and with GOV.UK colour tokens read
at run time.

`type-ahead.fit.spec.js` keeps the helpers only it uses:

| Helper              | What it does                                                           |
| ------------------- | ---------------------------------------------------------------------- |
| `govukInputStyleOf` | Reads computed properties of a plain GOV.UK input, optionally focused. |

The type-ahead style tests prove appearance by position, size relative to
another element, a GOV.UK colour token read at run time, or comparison with a
plain GOV.UK element.

The focus test compares the enhanced input's outline with GOV.UK's focus token
and width, and its whole inset shadow, colour included, with the plain GOV.UK
focused input's as read.

The typography test adds one guard: the enhanced input's font family names GDS
Transport. Without it the test would pass when the GOV.UK stylesheet failed to
load, because both inputs would fall back to the browser default.

The screenshot tests in `trade-imports-ins-tests`
(`tests/animals/e2e/visual/origin-of-import.visual.spec.ts`) capture the
type-ahead on first load, which shows the search button's colours and the
absent dropdown arrow, and with a chosen country and the region box showing.
No screenshot captures its focused or error state, so those two states are
proved by the type-ahead style tests.

Each type-ahead is also proved to offer a name when the trader's search differs
from it only by accents, with the matching letters in bold.

## Appearance

The screenshot specs live in `trade-imports-ins-tests` under
`tests/animals/e2e/visual/`. They show the arrival details question labels at
their medium size, the Upload documents actions column right-aligned, and the
Overview's two commodity total boxes with their captions.

Do not add fixed `rgb()` values, `box-shadow` strings, pixel sizes, font
weights, text alignment or class lists to a fit spec. Prove a look without a
screenshot by comparing it with a GOV.UK value read at run time or with another
element's size, and find elements by role, accessible name or heading, not by
class.

## Required checks for a journey change

```bash
npm run test:live-animals
npm test
PORT=3050 npm run test:fit:features
npm run lint
```

Run `npm run test:fit:journeys` when the change affects the complete journey or shared
FIT helpers.
