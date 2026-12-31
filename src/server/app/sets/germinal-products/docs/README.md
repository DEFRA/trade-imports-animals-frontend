# Germinal-products set and linear journey documentation

The germinal-products set supplies its own obligation manifest and linear trader
journey, mounted at `/germinal-products` beside the live-animals set.

Every page the set shows lives in its own feature folder under
`journeys/linear/features/`, complete: controller, template, copy, validation,
view model and tests. That holds where live animals shows the same page, even
an identical one. The set never binds a page from `shared/`.

Its main import reason page offers its own reason and purpose codes. Its
"What are you importing?" page has its own search and its own rule for how a
chosen row becomes a line.

In stub mode that search reads
`src/server/app/services/_capture/fixtures/germinal-commodities.json`, copied
from the MDM TST captures in `trade-imports-stub`'s
`src/main/resources/responses/mdmProductSearchResponses.json` for 05111000 and
05119985, and holding no species those captures do not.

Its Commodity details page asks the quantity, number of packages and total
gross weight of each species, the temperature once for the page, and never
lists a commodity's species individually.

Its review page has the set's own cards and species blocks.

The rules that are not page code (the entry guard, the task row status, the
stored-answer row demotion in `flow/stored-answers.js` and the section caption
lookup) are the platform's, in `flow/` and `shared/`, and both sets use them.
The set owns its action slugs, in
`features/notification-actions/notification-action-slugs.js`, and passes them to
the flow as `actionSlugs`. The shared application platform is documented in the
[platform index](../../../docs/README.md).

## Run and test

Run commands from the repository root.

```bash
npm run test:germinal-products
npm test
npm run test:fit:ci -- src/server/app/sets/germinal-products/journeys/linear/features/origin/origin.fit.spec.js
```

`npm run test:germinal-products` runs only tests under
`src/server/app/sets/germinal-products`. Use `npm test` for L1 composition, bridge,
convention and full-suite coverage.

## Recipes

Follow the live-animals recipes in
`src/server/app/sets/live-animals/docs/<recipe>.md`: `add-a-field.md`,
`add-a-page.md`, `add-a-section.md` and `add-a-collection.md`.

What differs in this set:

- its features folder is `sets/germinal-products/journeys/linear/features`
- its unit script is `test:germinal-products`
- its fit project is `germinal-products-features`
- it has the dashboard, hub, origin, commodities, import reason, transport, documents, addresses, check-answers, declaration, confirmation, amend, cancel-amend, delete-notification, notification-actions, start and system features, with no
  additional-details, cph-number or permanent-address features; its documents feature holds the set's own document cap, its start feature holds the answers a new draft opens with (certified for Germinal products) and its commodities feature holds the search page, the Commodity details page and the Identification details page, a line holding its commodity code, species names, quantity, number of packages, total gross weight, donor name or ID, collection date, production date and identification number or mark

The amend, cancel-amend, delete-notification and notification-actions features hold the set's own amend, cancel amendment, delete and copy pages. The amend page shows a summary of the notification and no status strip, the Commodity row of that summary names each commodity by its code, and the Number row is the total quantity. A submitted notification's view carries a view header, titled with its reference. A copy carries the trade answers (the PO approved reference number, origin with its region code, internal reference, the commodity line with its species names, temperature, import reason, purpose in the internal market, destination country, port of exit, certified for and the five parties) and leaves the quantities, identification, arrival, transport and documents to be given again.

## Upload documents in the browser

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

## What the upload handlers refuse

A correlation handle that arrives from the browser is used only when it has the
shape the journey mints, because a separator or a dot segment would otherwise
reach a backend URL path. A download echoes a content type only when the journey
accepts it on the way in, and serves anything else as bytes, so the browser never
renders it.

## Platform guides used by this set

- [Adding a set](../../../docs/add-a-set.md)
- [Architecture](../../../docs/architecture.md)
- [Flow machinery](../../../docs/flow-and-gates.md)
- [Persistence](../../../docs/persistence.md)
- [Validation](../../../docs/validation.md)
- [Testing the platform](../../../docs/testing.md)
