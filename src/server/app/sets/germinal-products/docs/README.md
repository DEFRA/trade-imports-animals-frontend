# Germinal-products set and linear journey documentation

The germinal-products set supplies its own obligation manifest and linear trader
journey, mounted at `/germinal-products` beside the live-animals set. Its origin
page is the shared `shared/origin-page/` machinery. Its consignment addresses
page, party pickers, party edit pages and address-return page are the shared
`shared/consignment-addresses/` machinery, bound by the set with its own page,
party copy and hand-off journey type.

Its main import reason page is the shared `shared/import-reason-page/`
machinery, bound with its page, copy and offered reason and purpose codes. Its
"What are you importing?" page is the shared `shared/commodity-search-page/`
machinery, bound with its page, copy, search and how a chosen row becomes a
line.

Its Commodity details page is the shared `shared/consignment-details-page/`
machinery, bound with its page, copy, the quantity, number of packages and
total gross weight asked of each species, the temperature asked once for the
page, and a commodity that never lists its species individually.

Its review page renders through `shared/review-page/` (template, rows, card
errors, reviewed token and review link) with the set's own cards and species
blocks. Its declaration and confirmation pages bind `shared/declaration-page/`
and `shared/confirmation-page/`, and its overview binds `shared/overview-page/`.

The rules that are not page code (the entry guard, the task row status, the
stored-answer row demotion in `flow/stored-answers.js`, the
notification list, the action slugs and the section caption lookup) are the
platform's, in `flow/` and `shared/`, and both sets use them. The shared
application platform is documented in the [platform index](../../../docs/README.md).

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
  additional-details, cph-number or permanent-address features; its transport and documents features bind the shared transport pages (`shared/transport-pages/`) and Upload documents page (`shared/documents-page/`) with the set's own pages, copy and document cap, its start feature holds the answers a new draft opens with (certified for Germinal products) and its commodities feature holds the search page, the Commodity details page and the Identification details page, a line holding its commodity code, species names, quantity, number of packages, total gross weight, donor name or ID, collection date, production date and identification number or mark

The amend, cancel-amend, delete-notification and notification-actions features bind the shared notification actions (`shared/notification-actions/`) with the set's own pages and copy. The amend page shows a summary of the notification and no status strip, the Commodity row of that summary names each commodity by its code, and the Number row is the total quantity. A submitted notification's view carries the shared view header, titled with its reference. A copy carries the trade answers (the PO approved reference number, origin with its region code, internal reference, the commodity line with its species names, temperature, import reason, purpose in the internal market, destination country, port of exit, certified for and the five parties) and leaves the quantities, identification, arrival, transport and documents to be given again.

## Platform guides used by this set

- [Adding a set](../../../docs/add-a-set.md)
- [Architecture](../../../docs/architecture.md)
- [Flow machinery](../../../docs/flow-and-gates.md)
- [Persistence](../../../docs/persistence.md)
- [Validation](../../../docs/validation.md)
- [Testing the platform](../../../docs/testing.md)
