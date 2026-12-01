# Germinal-products set and linear journey documentation

The germinal-products set supplies its own obligation manifest and linear trader
journey, mounted at `/germinal-products` beside the live-animals set. Its origin page is
the shared `shared/origin-page/` machinery and its consignment addresses page,
party pickers, party edit pages and address-return page are the shared
`shared/consignment-addresses/` machinery, each bound by the set with its own
page, party copy and hand-off journey type. The rules that are not page code (the entry guard, the task row status, the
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
- it has the dashboard, hub, origin, addresses and system features, with no
  check-answers, cph-number, permanent-address or commodities features

## Platform guides used by this set

- [Adding a set](../../../docs/add-a-set.md)
- [Architecture](../../../docs/architecture.md)
- [Flow machinery](../../../docs/flow-and-gates.md)
- [Persistence](../../../docs/persistence.md)
- [Validation](../../../docs/validation.md)
- [Testing the platform](../../../docs/testing.md)
