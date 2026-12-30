# Copy that has not been through a content review

The dashboard's Welsh copy is a machine draft that a translator has not
reviewed. Do not ship it to users without Welsh Language Standards sign-off.

The commodities feature's Welsh is also a machine draft. It writes counts in
the simple numeric style rather than risk wrong mutations. A translator must
review the count and pluralisation strings in
`journeys/linear/features/commodities/copy/copy.cy.js`, which are written as
functions.

The identification page's Welsh classification labels are machine drafts. A
translator must review all nineteen in the `identification.classifications`
block of the same file, which the single-select and the saved-animals table
both read. They are poultry and game-bird husbandry terms, so the ones naming a
breeding stage or an egg state need the most attention. The five identifier
labels beside them — identification number, flock ID, leg ring or band, mark or
clip and unique code — and their character-limit messages under
`identification.errors.identifierMax` are machine drafts too, as is the hatching
date's label and its invalid-date message.

The review's Welsh error summary entry for unfinished identification,
`errors.entries.animalIdentification` in
`journeys/linear/features/check-answers/copy/copy.cy.js`, is a machine draft.
A translator must review it.

The transporter list's Welsh results count is a machine draft too. A
translator must review it in
`journeys/linear/features/transport/copy/copy.cy.js`, where it is a function of
the number shown and the total.

The Welsh "Approval number: <value>" line of the selected transporter summary
is a machine draft, a function of the value, in the same file.

The Welsh "Selected transporter: <name>" inset above the transporter list's
table is a machine draft, a function of the transporter name, in the same file.

The transporter list's Welsh added-transporter banner text is a machine
draft as well. A translator must review it in the same file, where it is a
function of the sentence-cased transporter name.

The private and commercial transporter forms' Welsh phone number format error,
`phoneFormat`, is a machine draft too. A translator must review it in the
same file, on both forms. The edit address details page carries the same
Welsh text as `errors.phone.format` in
`journeys/linear/features/addresses/party-edit/copy/copy.cy.js`.

The address pickers' Welsh results count is a machine draft as well. A
translator must review it in
`journeys/linear/features/addresses/copy/copy.cy.js`, where it is a function of
the number shown and the total.

The declaration's Welsh responsibility bullets both complete the "nes iddo naill
ai:" lead-in, so both take the soft-mutated form: glirio (clirio) and gyrraedd
(cyrraedd). A translator must review them in
`journeys/linear/features/declaration/copy/copy.cy.js`.

The Welsh document-type labels are machine drafts. A translator must review all
thirteen in `journeys/linear/features/documents/copy/copy.cy.js`, which the
upload page and the review page both read. The ones carrying a slash need the
most attention: each joins two document names the English list pairs, and Welsh
mutation after the joiner has not been checked.

The permanent address page's Welsh is a machine draft too. A translator must
review it in `journeys/linear/features/permanent-address/copy/copy.cy.js`.
The consignment addresses page's permanent address section leaves in
`journeys/linear/features/addresses/copy/copy.cy.js` are the same machine draft
and need the same review. Do not ship either without Welsh Language Standards
sign-off.
