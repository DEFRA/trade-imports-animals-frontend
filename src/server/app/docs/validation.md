# Validation

Controllers own field validation. Obligations decide whether data is owed; they do
not define form schemas or messages.

## Library surface

[`src/server/app/lib/validate/index.js`](../lib/validate/index.js) exports the runner
and named Joi schema factories. Each field factory accepts unknown sibling keys so
a controller can compose only the rules it owns.

A required text rule with a length cap (`requiredMaxText`) and a required
whole-number rule (`requiredIntegerInRange`) are each one primitive, not
`compose` of a required rule and an optional one. `maxText` and `integerInRange`
allow the empty string, and composing schemas merges that allowance onto the
required rule, so a blank value would pass. `requiredExactDigits` is one
primitive for the same reason.

The whole-number rules take their bounds as a number or a bigint and compare
them with the typed digits exactly.

An empty allow-list rejects every value, because `Joi.valid()` with no
arguments leaves the `only` flag unset and the rule would degrade to any
non-empty string.

`decimalInRange` is an optional decimal rule: a blank passes, and a value is
digits with an optional decimal part, greater than 0, no sign, commas or units,
with surrounding spaces ignored. The caller passes the upper bound, the most
decimal places allowed and one message for each failure. The checks run in that
order and the first to fail gives its message.

`validate(schema, payload)` returns `{ value, errors }`. `errors` is `null` on
success or a flat `{ fieldId: message }` map. Validation runs with
`abortEarly: false`, while only the first message for each field is exposed.

### Required rules are single chains

The optional rules (`maxText`, `pattern`, `integerInRange`, `dateText` and the
rest) allow the empty string. Composing one onto `requiredText` with `compose()`
merges that allowance onto the required rule, so a blank value would pass. Each
save-blocking rule is therefore one Joi chain of its own: `requiredText`,
`requiredExactDigits`, `requiredMaxText`, `requiredEmail`, `requiredPhone`,
`requiredOneOf`, `requiredIntegerInRange`, `requiredDateTextInRange`,
`requiredDateText` and `requiredTime`.

`requiredOneOf` checks membership itself rather than with `Joi.valid()`, which
with no arguments leaves its `only` flag unset and accepts any non-empty string.
So an empty allow-list rejects every value.

## Controller contract

A collecting controller:

1. reads raw payload values
2. builds any service-backed schema at POST time
3. validates the payload
4. renders raw values with status 400 on error
5. commits the cleaned values on success

Build service-backed membership rules inside POST so they use reference data primed
at boot. A module-level schema can freeze an outdated service list.

Normalising validators return cleaned values. Persist `value` from the validation
result, not the raw payload. The guarantee is pinned by
[`src/server/app/lib/validate/persists-cleaned-value.test.js`](../lib/validate/persists-cleaned-value.test.js).

## Default messages

When a call site passes no message of its own, a rule in `lib/validate` falls
back to `validatorDefaults` in [`shared/copy.en.js`](../shared/copy.en.js) and
[`shared/copy.cy.js`](../shared/copy.cy.js). A default is a string, or a
function of the rule's limits that returns one, such as `maxLength(max)`.

`validatorDefaults` is its own export rather than a key of the shared `copy`
object, so [`lib/validate/validators.js`](../lib/validate/validators.js) imports
the fallback messages without the page copy. Each locale exports its own, and
[`copy-parity.test.js`](../copy-parity.test.js) holds the English and Welsh
defaults to the same shape.

## GDS error wiring

Keep the field name, input id and error-map key identical.
[`kit.errorSummary()`](../shared/kit.js) turns the map into links to `#fieldId`, and
the GOV.UK or MoJ macro renders the matching inline error.

## Save rules and completion rules

A required Joi rule can block a malformed or blank page save. Obligation `status`,
scope and `requires` rules decide whether the journey is complete. These are
separate checks: saving an optional blank is allowed, while submit readiness still
reflects every in-scope mandatory obligation and group invariant.

"Save and return to overview" runs the same checks as "Save and continue", with no
opt-in. An answer the page requires that is missing, or an answer that breaks its
rule, keeps the user on the page with an error for each and what they entered kept.
An answer the page leaves optional may be left blank on either button. The hub exit
only changes where a valid save goes.

One page's validation is stated once with `pageValidation`, then read against a
submitted form and against the answers already stored (the task list and the review
page). The field set is the same for both readings. The reading that is running is passed
to each rule as `stored`, so a rule may change its wording or how it treats a blank.
One broken rule can be worded for each: "Select a port from the list" suits a
trader who has just mistyped, and not one whose stored port has since closed. A rule
may also use `stored` to refuse a blank answer on submit, with `requiredOneOf` or
`requiredDateText`, while accepting it on the stored reading, with `oneOf` or
`compose()`, so a page with a required answer does not open in error before the
trader has answered. See
[`import-reason/validate.js`](../sets/live-animals/journeys/linear/features/import-reason/validate.js)
for an example. Errors come back keyed by the page's own field names.

The stored reading runs for every page on every submission, so a page whose stored
check needs a service falls back to the shipped list rather than failing an
unrelated page's submission.

[`src/server/app/flow/prerequisites.js`](../flow/prerequisites.js) adds the separate
continue-time gate for configured fields that must be answered before later pages
open. See "Navigation and status" in
[`flow-and-gates.md`](flow-and-gates.md#navigation-and-status) for which pages Overview
offers and where Save and continue lands.

## Dates and structured values

The date helpers validate a `dd/mm/yyyy` text value, then
[`kit.readDateAnswer()`](../shared/kit.js) stores `{ day, month, year }` when the
text parses as `d/m/yyyy`, else the text as entered, so validation can show it again.
`kit.dateField()` creates the MoJ date-picker view model, and carries optional
`minDate`/`maxDate` through to the picker's `data-min-date`/`data-max-date`
attributes.

`dateText` leaves the field optional: a blank value passes before the calendar
check runs. `requiredDateText` is the save-blocking form, and takes two messages
so a blank answer and an unreadable one read differently (see "Required rules
are single chains").

`requiredPhone` takes a length cap and three messages: blank, over the cap, and
holding anything but digits, spaces and `+ ( ) -`. The length check runs first,
so a value that is both too long and holds other characters shows the length
message.

Why the date code is built the way it is:

- The shape check runs before date-fns parses, because date-fns reads `yyyy` as
  one to four digits, so `27/3/26` would parse as a year in the 1900s and slip
  under a `max` bound.
- A parsed date is re-anchored at midnight UTC, because `parse` returns a
  local-time `Date` and the calendar day it names is what matters.
- The wire date is built from the parts and never through a `Date`:
  `new Date(year, month - 1, day).toISOString()` reads the container's zone, so
  a 21 July arrival comes out as the day before in a `Europe/London` container
  during BST. It is right on a UTC laptop and wrong only in production.
- An all-blank optional date passes validation as empty parts, and padding them
  gives `0000-00-00`, a date the API rejects, so incomplete parts give no wire
  date.
- A calendar date is read off its UTC components, because the value already is
  the day. A moment is converted to the service time zone, because the day it
  fell on depends on the zone.

`dateTextInRange` layers inclusive `Date` bounds on top of the `dateText`
calendar check. The caller supplies the bounds, so the policy and the
current-date read stay in the journey feature, out of `lib/validate`. A picker
bound is not enough on its own. The MoJ date picker is a free-text input, so the
server rule enforces the window and the `data-min-date`/`data-max-date`
attributes only hint the calendar to the user.

The date rules tell a value not in the day/month/four-digit-year shape from one
in that shape that is not a real date. `dateTextInRange` words the first
differently when given a `formatMessage`, and otherwise both read as its
`invalidMessage`. The required forms show their invalid message for both.

The two sides take the bounds in different forms, and mixing them fails
quietly. `dateTextInRange` compares raw timestamps, so `min`/`max` must be
midnight-UTC `Date`s — a `new Date()` carrying a time loses that whole day from
an inclusive bound. `kit.dateField()` writes its values straight into an HTML
attribute, so `minDate`/`maxDate` must be `d/m/yyyy` text, which is all the
picker parses. `arrivalWindow()` returns both shapes for this reason: `min`/`max`
for the validator, `minText`/`maxText` for the field. Build bounds with the
[`calendar.js`](../lib/validate/calendar.js) helpers rather than by hand.

A page that draws the date picker and validates the same request reads the
clock once and passes the resulting window into both, rather than calling
`arrivalWindow()` a second time at validation — two reads in one request
could disagree across midnight. A reading that arrives with no window of its
own, such as a stored read with no picker to bound, takes the window as it
stands at that moment.

Structured values such as addresses are opaque to model completeness: a non-blank
object is filled. The collecting controller must validate required subfields before
it commits the object.
