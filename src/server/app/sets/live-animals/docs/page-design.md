# Page design decisions

Why the journey's pages look and behave as they do. The behaviour spec says
what each page does; this page holds the reasons that would otherwise sit in
code comments. Commodity rules are in [Set-owned services](services.md).

## Overview (hub)

- The task list is headed "Notification task list" and split into five numbered
  sections. The numbers are part of the heading copy, so reordering a section
  means editing its copy too.
- A task reads "Complete" or "To do" and nothing else. A part-answered or
  optional task reads "To do". A task whose stored answer no longer passes its
  own page's rules also reads "To do": the hub works this out per request. A
  task also reads "To do" while an answer its page asks for is still missing
  and no part key can carry that answer — a permanent address sits inside a
  collection, so no scope key names it: the bridge's `statusOf` stays the only
  roll-up over a row's parts, and the platform's `rowStatus` (`flow/section-status.js`), fed by the set's row data, may hold such a row
  short of Completed until the answer is given. A section the page shows but
  asks nothing of yet, such as the permanent address section on a line with no
  animal identified, does not hold the row back. `rowStatus` stays synchronous
  and free of I/O either way.
- Every task is a link from the moment the notification exists, so a trader
  can work in any order. A task that does not apply to the consignment is
  left off the list rather than shown shut.
- The identification task appears for any consignment that holds a chosen
  commodity line, and is Not applicable only when the notification holds
  none. Its part, `commodityLines`, is always in scope, so `statusOf` never
  reaches Not applicable for it; the row carries its own applicability test,
  the same one the identification page uses.
- The commodity details task comes first in the second section, then
  identification, then additional details: the journey's page order, which
  Save and continue follows.
- Only "Consignment addresses" carries a hint. A row with no hint gets no hint
  slot, because `govukTaskList` draws an empty hint element for
  `{ text: undefined }`.
- The animals total is the sum of the lines' numbers of animals, so it
  always shows a figure: zero both before any commodity line has been added
  and once lines exist with none of them given a number of animals. The
  packages total is the sum of the lines' numbers of packages and shows a
  figure the same way.
- The commodities block, the task list and each numbered section are regions
  named by their heading, and each total box is a region with a name of its
  own, so a screen reader can list the regions and jump between them. Each
  total box shows its label as a heading, but the region takes its name from
  its own copy (Animals summary, Packages summary), so a screen reader lists
  it apart from the label.
- With no commodity chosen, the commodity details task is still a link: the
  consignment details page asks the commodity question rather than drawing an
  empty table, and a task opened from the overview goes on to the next page that applies
  when saved.
- Each hub group renders a task list of its own, and `govukTaskList` stamps
  the group id on the status of every item in it.
- The overview has no back link. It is the top of the notification; the way
  out is "Return to dashboard" or the service navigation.
- "Review and submit" is a button under the task list, offered whatever is
  still owed, so a trader can read back what they have entered at any time.

## How a page ends

- A page the overview links to directly ends with all three controls: the
  primary and its save-and-return control side by side, then its cancel link
  on its own line below them, so a trader can stop and leave from where the
  overview sent them. Every one of these pages reads "Save and return to
  overview" and "Cancel and return to overview".
- Origin of the import is the one overview-linked page without the return
  controls, because the design gives it "Save and continue" as its only way to
  save and move on, on a draft and while amending alike.
- The two return controls name the page they lead to, which is headed
  "Overview". "Hub" is the internal name for it and reaches no screen.
- A page reached from another page ends with the primary alone: the permanent
  address page, the role address pickers and the transporter type question
  leave the way the trader came in, while the CPH number page always leaves to
  the consignment addresses page, however it was reached. The two
  transporter details forms are
  the one exception: each ends with the primary and a secondary "Cancel and
  return to dashboard", because a trader who opened one did not come from the
  hub and the design gives the add route its own way out of the journey.
  Saving either form returns to the transporter page, which shows the new
  transporter under "Selected transporter" (see below), and Back goes where
  the trader came from.
- While a notification is being amended, every page except check your answers
  ends exactly as it does on a draft: Save and continue, then its own
  save-and-return control, then its own cancel link, wherever the draft page
  shows them. Save and continue goes on through the journey to check your
  answers, the save-and-return control goes to the Overview, and the cancel
  link goes to the Overview without
  saving the page. Upload documents posts its own form from both buttons. The
  status strip shows the Amend status and its Cancel amend link. The two
  transporter details forms keep their own primary and cancel even
  while amending. Check your answers ends with its own controls instead:
  Continue, Cancel amend, then Delete.

## Check your answers (review)

- The review's Back link goes to where the trader came from: the last journey
  page, the Overview or the dashboard, on a draft, an amendment and a submitted
  notification alike. Reached any other way it goes to the Overview while
  amending and to the notification list on a draft or a submitted notification. See
  [Back on check your answers](journey-flow-and-gates.md#back-on-check-your-answers).
- The review has five numbered sections. Each card stands directly under its
  section heading, titled one heading level below it.
- Each card has one Change link, in its heading. Rows carry none, except:
  - the first row of each species block: Change opens consignment details
  - each species block's Identification details table: Change opens animal
    identification
  - the transit countries row

  The Consignment addresses card carries no row link: a party row has none. An
  address copied onto the notification that breaks the address-book rules is
  reached from its error summary entry, which links to its edit page.

  The transit countries read back in a "Transit countries" subsection of the
  Arrival details card, with their own row-level Change link, when they apply.

- Each party reads back as the name, then each non-empty
  address line, town or city, county and postcode, then the country, each on
  its own line, with no telephone or email.
- The Consignment addresses card carries a "Permanent address" subsection after the county
  parish holding row, with one entry per animal that has a saved permanent
  address. Each entry is keyed by the animal's species common name and number
  and holds that animal's name, address lines and country, with no telephone or
  email. An animal that still owes one has no entry: the card that shows the
  answer is not the card that owes it. With no animal holding a saved address
  there is no subsection.
- The county parish holding number reads with slashes, such as 12/345/6789,
  wherever it is shown. It is stored as nine digits.
- Each species block's identifiers sit under an "Identification details"
  heading, in a table that heads only the identifiers the species was asked
  for; it carries no permanent address column.
- A blank answer on a finished card reads "Not applicable", and the cell
  carries an empty flag, not just that text, because a trader can type "Not
  applicable" into a free-text answer. On a card that still owes answers,
  every blank cell, required or not, has no visible text and no flag, and
  "Missing" is announced only to a screen reader. The card's red left border
  and "Complete ..." line are the only visible marking.
- Every task row belongs to exactly one review entry, so "no unfinished entry"
  and `readyForCheckYourAnswers` give the same verdict.
- Commodity cards carry no card id, so the error summary names commodity details
  without marking a card, and names each species with no number of animals and
  links to its own block, which shows no message.
- Unfinished identification is one error summary entry, "Complete
  identification details", however many lines owe a record. It has no card on
  the review and links to the Identification details page, which returns to
  the review.
- The documents section always shows, because documents are part of the
  notification even when none are uploaded. Each uploaded document has its own
  card titled "Document n", with rows Document reference, Document type, Date
  of issue and Attachment, which reads the uploaded file's name. With none
  uploaded there is one "Document 1" card whose Document reference reads "Not
  applicable".
- Every document card carries the documents card id. Only the first carries
  the anchor the error summary links to, because a page holds one id per
  anchor. Every document card carries the documents error line and border, and
  hides its blank cells: the documents answers are one unit of "unfinished"
  that the review cannot split by document, and the border and line are the
  only visible marking of hidden blanks.
- A draft is headed by its reference, a Draft tag and the date created, in
  place of the review heading and status bar. Its header offers Copy as new
  then a red Delete, and an Import reference numbers section as for a
  submitted notification. It keeps its Change links, error summary and
  Continue. An amendment keeps the review heading and status bar.
- A notification recorded as Submitted is viewed with its reference, a
  Submitted tag and the date submitted, in place of the review heading and
  status bar. Its header offers Amend this notification, Copy as new and
  Delete, and an Import reference numbers section shows the notification
  reference and the customs document code as selectable text. The view has no
  Continue form, no Change links and no document scan errors.
- The view of a notification that cannot be found shows the service's standard
  page not found.
- The means of transport row reads the arrival page's own label for the
  stored code, so the two cannot differ.
- An answer the reference data has since retired is named on the review with
  the message its own page gives. An unfinished card says "complete" instead
  of the stale answer's message.
- A party never answered raises no address error. Its card is unfinished.
- The main-import-reason card carries the exit answers, and its one Change
  link reaches the page that collects them.
- A summary entry for a card that is out of scope is absent, so every entry
  links to an anchor the page carries or, for identification, to its page.
- Each card's Change link ends, for screen readers, with the card's title in
  lower-case words.
- The review's form ends with one button group, and no heading or sentence
  stands above it. On a draft the group is Continue alone, its Delete sitting
  in the header. While amending it is Continue, a secondary Cancel amend, then
  a red Delete.
- An unfinished card's line is the same in the error summary and in the card,
  so a trader reading either sees the same words.

## Submitted page

- The page goes from the reference panel straight to what the trader still
  owes. The declaration date is shown only on the declaration page.
- Documents are not required to submit. The page lists the ITAHC as still owed
  unless an ITAHC is among the journey's documents, whatever its scan state.
- After the ITAHC item, the page lists "complete the animal identifier
  information in the notification" when any field asked of a saved
  identification record is blank, on any commodity, classification and dates
  included. A classification or a date still does not count as the record's
  identifier.
- The help links to HMRC open in a new tab. Their visible text is unchanged
  and a visually hidden "(opens in a new tab)" tells screen reader users.
- The customs link goes to HMRC's customs, international trade and excise
  enquiries page, not its contact index, which lists every tax and helpline.
- "Create a new notification" is a form button styled as a link, because
  starting a notification creates a record. It is offered so a trader with a
  second consignment need not return to the dashboard to find the start
  button.

## Declaration

- The confirmation is one small checkbox in a fieldset whose legend is for
  screen readers only, so a lone checkbox still has a group label.
- The page carries no status strip, at a first submission or an amendment.
- The date of declaration is shown in bold.
- The hidden `step` tells a Submit from a Continue, because an unticked box
  posts nothing.
- The checkbox is never pre-ticked, because a tick left by a submit refused
  as stale was given to older content.

## Origin of the import

- The country is required on save and continue. An empty answer is refused with
  **Select a country of origin**; a typed value not in the list is refused with
  **Select a country from the list**. A saved country the reference data no
  longer offers is refused on submit with its own message.
- The list names a territory with its country, "Canary Islands (Spain)", and
  is sorted by the name shown.
- With JavaScript the region code box shows the country's code as a fixed
  prefix, empty until a country is picked and filled in as soon as one is, so
  the trader types only the rest. Without JavaScript there is no prefix. The
  stored answer is the whole joined code either way.
- The server always draws the prefix, so a revisit or an error shows the saved
  or submitted code at once. Styling hides it until GOV.UK Frontend's
  JavaScript can run, and a small client module updates it on a change of
  country.
- The country-to-prefix rule has one owner on the server. The page hands the
  browser a map built with it, and the module only looks the chosen country up.
- A code typed with the country's code and a hyphen (for example "FR-75") is
  recognised and not doubled. A code typed with the country's letters but no
  hyphen (for example "FR75") is kept as typed and joined to the prefix
  ("FR-FR75"), because a real region code can begin with those letters.
- The region code is required under Yes, and stored only with a country's
  prefix. Under No, or with no country, the stored code is empty.
- The rules measure the typed part with any typed prefix removed, whatever the
  answer; the page shows back what was typed.
- The region code box stops typing at the same length the rule allows. The
  stop applies to the raw text, so a trader without JavaScript who types the
  country's code before a rest of more than two characters has it cut short.
- Clearing the country clears the region code too, because the prefix
  depends on the country.
- The internal reference is checked for length only. It is the trader's own
  and keeps their punctuation.
- The back link follows the rule in
  [Entry guard and the Back link](journey-flow-and-gates.md#entry-guard-and-the-back-link).
- The status strip shows from the first request.
- Stored answers are re-checked against the page's rules when the page opens,
  so a country the reference data no longer offers is named on the page.
- The overview origin task reads Complete only when a country is chosen and
  the region of origin code question is answered (Yes with a code, or No).

## Main import reason

- A question two reasons ask has a form field per reason, because two inputs
  cannot share a name. Both map back to the one answer.
- The reason a reveal belongs to carries the explanation, so its follow-up
  questions ask with a label alone, and the exit date keeps only its worked
  example.
- The unreadable-date message does not repeat the field name that the label
  already gives.
- The destination country and port of exit are type-ahead searches using the
  shared search control, with the look the origin and port of entry searches
  share: a bold label and full width.
- Type-ahead suggestions match ignoring accents as well as case, so plain
  letters find "Côte d'Ivoire".
- Origin and port of entry share the medium label, but this page asks its
  searches as follow-up questions, so it sets the small label itself, and
  "Select one" in both the empty box and the select's first option.
- The exit date has a regular-weight label and a GOV.UK margin override on its
  form group. GOV.UK Frontend zeroes
  the bottom margin of the last form group nested in another, which would leave
  the date box touching "Port of exit".

## Additional details

- The certification hint names the ITAHC because a trader holds several
  certificates, so "the health certificate" does not say which one the
  certification purposes are copied from. The abbreviation matches the
  documents and review pages.

## Identification

- The page uses the full-width surface so the tables and cards fit. The error
  summary, caption, heading and inset text keep a two-thirds reading width.
- Identification is grouped by commodity: one section per commodity headed
  "<commodity name> (<commodity code>)", holding one card per species. The
  card is built from GOV.UK summary card styling and `govukTable`, not the
  prototype's custom CSS and div grid, so tables keep their meaning and
  reflow at 390px.
- The saved-animals and Selected commodities tables set
  `app-table__cell--break-anywhere` on their cells. It is a deliberate custom
  class so long unbroken identifiers and commodity names wrap inside table
  cells at 390px.
- A species with no number of animals has no card, and a consignment whose
  species all lack a count shows the summary and no cards.
- The card title is the species name, with "Change number of animals" beside
  it naming the species. The link pushes this page onto the trail, so Back on the count page returns here and Continue on
  Commodity details goes on to the next page that applies.
- While animals remain the card shows the entry form, then the in-card button,
  then the saved-animals table. A finished species shows its saved animals
  alone, with no form, no button and no completion message. A count lowered
  below its saved records still shows the over-count message.
- The in-card button says what pressing it does next: "Save and add another"
  while more than one animal is outstanding, "Save and finish" on the last,
  and it is a primary button. It reads every card, saves each card holding
  typed values and reloads with those forms empty. A value that fails
  validation in any card blocks the save and every typed value stays in its
  field. The pressed card must hold a value itself, whatever the other cards
  hold. A line of one animal has no in-card button.
- A line whose commodity is identified once per species asks for one record,
  whatever its number of animals. Its card shows no "Enter details for ...
  n of m" heading and no in-card button, saves its record like a line of one
  animal, and shows no over-count message however many records it holds.
- "Save and continue" and "Save and return to overview"
  save only the forms of species with one animal. Values typed into the form
  of a species with more animals are neither validated nor saved by them.
- Pressing Enter in any field presses the page's hidden default button. It
  saves every card holding typed values, species with more animals included,
  and keeps the trader on the page when one of those was saved. The hidden
  button comes first in the form so that Enter never presses a Remove button
  or the visible "Save and continue".
- An identifier has one name, used both on the entry field and as the
  saved-animals column heading. Labels are regular weight. No field has a hint
  except the hatching date, which carries an example date as a date field must.
- A field is asked in the form its kind calls for: a typed identifier as a text
  input, a classification as a single-select, a date as a date picker.
- The saved-animals table has one column per field that species' panel asks
  for, not per field the trader filled: whichever of the commodity's
  identifiers, classification, free-text answers and dates the mapping gives
  it. The header row says which the line expects, and an empty cell shows which
  are still missing.
- Removing an identifier record is a POST on the card form with no GET, so a
  link cannot trigger it.
- The page is skipped only when the notification holds no commodity line.

## Commodity pages

- A choice made under an earlier search has no tick box on screen, so it is
  sent back with the form as a hidden value.
- With JavaScript the results refresh in place as the trader types, ticks,
  removes or clears, through the shared multi-select search. The results are
  the ones the page renders without JavaScript, so the ordering, labelling and
  selection rules below hold on both paths. A polite status message gives the number of species a typed
  search lists, or "No results found". A tick, a Remove or Clear all is not
  announced, because the box and the tally already show it.
- After a Remove or Clear all, the button pressed has gone, so focus moves to
  the search box. After a tick, focus stays on the tick box.
- Without JavaScript a tick cannot refresh the tally, so an "Add selection"
  secondary button sits under the results. It runs the search again, keeping
  the term and the ticks, and the tally catches up. With JavaScript
  the button is hidden, because a tick refreshes the tally itself. The button and
  its copy are agreed for now, and will be revisited when the designers pick
  up their no-JavaScript ticket.
- The results are a list joined to the bottom of the search box, as the
  design draws it: one heading row per commodity, its species beneath, striped
  rows ruled the full width of the list (the first species under each heading
  shaded), no ring round a hovered tick box, and a scroll once the list is taller
  than about six rows. Each commodity stays a fieldset whose legend is its
  heading, so a screen reader hears the species grouped by commodity.
- A commodity's heading in the results, and in the tally, reads as
  its name with its code in round brackets, such as "Cattle (0102)", where the
  service knows a name for the code, and as the code alone where it does not.
  The names come from `commodityNameFor` in the set's commodities service; the
  Commodity details page still names a commodity by its code.
- With JavaScript, Escape in the search box or a click outside the search hides
  the list, keeping the term and every choice, and focusing or clicking the
  search box shows it again. The list hides once the click has landed, so a
  click on a button below the list is not moved out from under the pointer.
- The tally, the panel of what has been chosen, shows a chip per species,
  under its commodity's heading,
  as the design draws it: the species' Latin name and a cross named "Remove"
  and that Latin name. Clear all sits beside the count, as a form
  button styled as a link that posts the page form.
- If the results cannot be fetched, the page is posted as it is without
  JavaScript, so the trader still gets the results.
- One result is announced as "1 result available". The design announces
  "1 results available"; the singular is open with the designer.
- A search's results are listed in order: the commodity groups by their
  code, and each group's species by the label they are offered under, over
  the page of results the search returned.
- A species reads as its Latin name with its common name in round
  brackets wherever it is listed or named — the search results, Commodity
  details, the Selected commodities tables and Identification details, but
  not the tally's chips, which the design gives the Latin name
  alone — and as its Latin name alone where the
  reference data holds no common name for it. The permanent-address rule and
  the identifier-column rule read the line's stored Latin name rather
  than that label, so a species whose common name changes what it reads as
  still gates the same way.
- The tally offers a removal per chosen species, posting the page
  form with the species' key in the button value so the entry pressed is the
  entry removed however the panel is ordered — the same rule the Transport
  section states at the Transit countries bullet below.
- Because a tick box on screen carries no hidden value, a removal naming a
  choice the post no longer carries, because the trader unticked that box
  first, is honoured and nothing is logged. A removal naming a key the stored
  search rows never held is refused with a bad request and one logged
  refusal — reachable by a tampered post, and by a page left open across a
  save and a later removal of that commodity line on commodity details,
  because a save empties the stored search rows.
- Commodity code 01061900 covers several commodities and hundreds of species.
  Each chosen species gets its own Selected commodities row, named by the
  species, on both Commodity details and Identification.
- The commodity heading on Commodity details is set at the larger size because
  the commodity blocks are the substance of the page. The type steps down from
  commodity to species to quantity labels, and the labels carry a size so they
  do not read at the weight of their hints.
- The number of animals question has no hint because the page repeats it per
  species, so an example would repeat with it.
- A search option shows the species label with the part the query matched in
  bold, so a trader can see at a glance why each result was offered.
- The inset's second sentence stops a reader concluding that goods with no
  certificate need no notification.
- A removal leaves the trader on Commodity details while a line is left, with
  every number they had typed still in its field, because the page answers
  the removal itself rather than redirecting to it. The page is one form,
  opening with a hidden submit before the selected-commodities table, so
  Enter hits it rather than the first Remove, and ending with the save
  actions. Each Remove carries the entry it removes — the
  commodity's code on a code row, the line's key on a species row — so a
  repeated or stale removal is refused rather than taking another row, the
  same rule this doc states above for the tally and below for
  transit countries. A removal that empties the selection still goes to the
  commodity question, because that is where the next answer comes from. A
  removal is a POST on the page form with no GET, so a link cannot trigger
  it.

## Consignment addresses pages

- The backend names the place of destination `destination`; the journey says
  `placeOfDestination`. Every other role has the same name in both.
- The consignment addresses page gives each party its own section: a medium
  heading, its hint, then either a named "Add a …" link or the chosen address
  in an inset text with Change and Edit details under it. The trader sees
  which full address they chose, name and every address line. The county
  parish holding number follows the same section shape, with its number read
  with slashes on one line and no Edit details. A section with no address may also offer a
  "Same as …" control that fills it from another party's address: place of
  origin fills the consignor, and consignee fills both the importer and the
  place of destination. No other pair offers one, and a section already
  holding an address never offers one.
- The page is one form, so a "Same as …" control posts it: pressing one shows
  the page again with the target section filled and no success banner.
- Each section is a region named by its heading, so a screen reader lists the
  parties. The add link names the party, so it needs no visually hidden
  suffix. Change, Edit details and a "Same as …" control keep a visually
  hidden suffix naming the party, because two sections would otherwise offer
  the same link or button name — both the importer and the place of
  destination offer "Same as consignee".
- The inset shows the name in bold, then each street line on its own line.
  The locality, county, postcode and country join into the last line, as in
  "Hull, HU9 5PX, United Kingdom". The country is the name held on the
  notification's copy of the party, so the page never asks the address book.
- Every party link carries the trail. A trader sent here from check
  your answers goes out to the picker or the edit page and has to come back
  here, and Save and continue here goes on to the review page.
  The county parish holding link carries the trail alone: its page's Back and
  Save and continue always answer this page, with no marker needed.
- Each party picker searches the address book from the submitted search box:
  a medium "Search" label, the hint "Name, address or country", and a square
  GOV.UK blue icon button joined to the box. The button is named "Search" for
  screen readers and is the form's first submit, so Enter in the box runs the
  search. The box and button are half the content column wide.
- The picker is one form. The search and Save and continue are told apart by
  their `action` value. A ticked row travels across a further search in a
  hidden field, with no client JavaScript. A page link is a GET, so it carries
  the address the server already holds for the party, not a row ticked on this
  visit and not yet saved.
- Edit details follows a section's address whether the picker copied it onto
  the notification or a "Same as …" control filled it from the paired party;
  with no address held the edit page sends the trader to the picker.
- The edit page refuses a phone number holding anything but digits, spaces
  and `+ ( ) -` with the transporter forms' error, giving example numbers,
  before anything is saved. A phone number over 20 characters shows the
  length error instead. The edit page writes only to the notification, never
  to the address book.
- Reopening a party's picker pre-ticks the record that party's address was
  picked from, when the role's list still holds it.
- An inset above the results names whichever address the picker currently
  holds as chosen, "Selected address: <name>", on every page and after a
  search. The address comes from the `selected` query parameter, the posted
  field or the party's saved answer, so the name shows on a page that does
  not hold its row.
- A picker is reached from the consignment addresses page, not from the hub,
  so it ends with the primary alone.
- "Add a new address" is a secondary button beside the heading, shown only
  outside stub mode. It leaves the journey for the address book, so it sits
  with the page and not inside the search form.
- The results sit under the heading "Select an address", with the count
  straight under it: eight a page, counted against every address the picker
  found — the role's whole list, or the matches when a search narrows it.
  GOV.UK pagination follows the table where more than eight were found, and
  its links carry the search term and the address held as chosen. The table
  is one fieldset
  whose visually hidden legend repeats the heading, so a screen reader names
  the group of addresses. With no matches the message takes the place of the
  count.
- A save with nothing chosen leaves without refusing and commits nothing, so
  the role stays empty or keeps the address it held. An address that is not
  in the book, or no longer in it, is refused with the role's error. A
  missing or deleted selection travels as no selection, and a Change link's
  context is kept on every way out of the picker.
- The permanent address section is a third section shape, for a consignment
  carrying a cat, dog or ferret line, alongside the party sections and the
  county parish holding section. Its hint is a lead-in sentence followed by
  two bullets, not the party sections' single-line hint. Once every animal
  that needs one has a permanent address, the section shows one address —
  every addressable animal saved against the place of destination, or only
  one animal needing one — or otherwise the one line "Permanent addresses
  added for N animals", N being the number of animals that need one. Either
  shape carries a "Change" link and no "Edit details": the address was
  hand-entered or copied from the place of destination on the permanent
  address page, never picked from the address book, so there is no record
  there to edit.

## CPH number

- The three part labels stay on screen. Three unlabelled boxes under one
  legend would be harder to use than the single field they replace.
- A CPH number is two digits of county, three of parish and four of holding,
  so the example hint shows that 2/3/4 grouping, with no comma and no full
  stop.
- The help names APHA documents, then links to the GOV.UK guidance for checking
  a holding's details.
- The boxes set no character limit, so nothing typed or pasted is cut short.
  When the county box holds nine digits, with or without spaces or slashes,
  and parish and holding are empty, the number is split into its three parts
  on save. Anything else, such as `1234` in the county box, goes through the
  per-part checks unchanged and every box keeps what was typed. Each box turns
  the browser's saved values off and asks for a digit keypad.
- Nothing moves focus between the boxes (WCAG 3.2.2; GOV.UK forms do not
  auto-advance).
- One error message belongs to the group, not to each box. The date-input row
  classes only sit the boxes side by side.
- The page can be saved with every box empty: no number is saved, any number
  saved before is cleared, and the gap is held at submission rather than
  refused here.
- The number is stored as nine bare digits.

## Permanent address

- Reached only from the consignment addresses page's Permanent address
  section, for a consignment carrying a cat, dog or ferret line.
- Its cards come from the animal identifier records already entered, one per
  animal, never from the line's animal count: the permanent address is
  stored on the animal identifier record, so a card can only exist once that
  record does.
- When at least one commodity line needs a permanent address and no line
  that needs a permanent address has an animal identified yet, the page
  shows no cards and a message takes their place. When any line that needs
  a permanent address carries a number of animals, the message is "Identify
  an animal on identification details before you can continue.", linking to
  the identification details page. When no line that needs a permanent
  address carries a number of animals, it is "Add the number of animals on
  consignment details before you can continue.", linking to the consignment
  details page. The save control still renders but writes nothing.
- Each card asks once, as its own radio group legend, whether the animal
  lives at the place of destination or at a new address. The page carries no
  second question above the cards.
- Choosing "Enter a new address" requires the name or organisation name,
  address line 1, town or city, postcode or Zip code, email address and
  phone number; address line 2 and county may be left blank. Every field's
  character limit and over-long message are the ones the owning
  `address-rules.js` already builds for the party-edit page; this page
  states only its own required messages, and no format check on email or
  postcode. The phone number uses the party-edit page's phone rule from the
  same file: anything but digits, spaces and `+ ( ) -` is refused with its
  format error, giving example numbers, before anything is saved.
- A permanent address counts as complete once it is held. Completion does
  not check its fields again, so the phone rule applies only on save.
- Choosing "Same as the place of destination (POD)" before the notification
  has one is refused on that card's radio group, naming no animal, on the
  field or in the summary.
- The error summary names the card's animal for an address field's refusal
  ("Enter address line 1 for Felis catus 1"); the message on the field itself
  stays plain ("Enter address line 1").
- The new-address fields ask no country; a hand-entered address always
  records the United Kingdom.
- The phone field is the one new-address field with a hint. A trader giving
  an address outside the UK cannot otherwise know the number is dialled from
  here.
- An animal left with neither option chosen saves with no permanent address;
  the save still succeeds for the others.

## Documents

- The file field is labelled "Attachment", the noun the review also uses.
- The Status column reports the check's progress ("Scanning for virus", "Check
  completed"), and on a refusal names the reason the upload service gave where
  the page has wording for it ("Virus found", "Upload failed", "Download
  failed"); a reason it has no wording for stays "Rejected" rather than being
  named wrongly.
- A document is started by any of its reference, type (offered or not), date
  of issue text or a chosen file. Any save button then keeps every answer
  typed, says what is missing, and adds nothing, or adds the document when it
  is complete, rather than dropping the part-filled form.
- The file size limit is whatever `MAX_FILE_SIZE_MB` in
  `journeys/linear/features/documents/upload-config.js` holds; nothing else
  states a figure. While the add form is open, every save button posts the form
  and its file to the upload service's `/upload-and-scan` session rather than
  to this service, and that session is opened with that limit to enforce, so
  the CDP ingress body cap does not bound it. The page states the same figure
  and checks it in the browser for any submit that sends the file, so a trader
  learns a file is too large before spending time uploading it. When the add
  form is closed, or a taken-on document or a removal is waiting to be
  retried, the save buttons post to this service and send no file, so the
  retry runs before anything else on the page.
- A file carrying no bytes is the right type and under the size limit, so it
  reaches the page rather than being stopped before it; the page is where it
  is refused, and nothing is added.
- With JavaScript on, the upload control the page shows is not the original
  file input, so the oversize summary error points at the control a trader
  can focus rather than at the hidden input behind it.
- The upload service decides for itself whether to take a file and may refuse
  one as too large on receipt; the page renders that refusal in its own
  wording.
- The page uses the full-width surface so the added-documents table fits. The
  guidance and the fields keep a two-thirds reading width.
- With no documents, the File upload card shows no table and no sentence.
- The Document reference field has no hint.
- The reference cell breaks a long unbroken reference onto further lines, so
  the table stays inside the card. The actions sit at the right-hand end of
  each row.
- Exception to the "no custom CSS" rule in `.claude/rules/gds.md`: the
  reference cell carries `app-table__cell--break-anywhere`.
  `govuk-!-text-break-word` sets only `overflow-wrap: break-word`, which
  leaves a table cell's minimum width at the unbroken reference, so a
  reference of the maximum length pushes the table past the card.
- The limit error links to the documents already added, not to the Attachment
  field: at the cap the add control is shut, so pointing a trader at the file
  input would send them to a control they cannot use, while the table shows
  the documents they already hold.
- Every document field is mandatory per record and there is no edit page, so
  presence is checked when a document is added.
- The error summary lists the fields in the order they appear on the page.
- The document type select opens on its select text, which carries no value, so
  a form left on it submits an empty type. One message covers both mistakes a
  select can make: left on the select text, or carrying a value the page never
  offered.
- The offered document types are service-backed and primed at boot, so the
  type check is built for each add, not frozen at module load. The select's
  items, the add form's type check and the vocabulary this service sends to the
  backend are all one ordered list, so the order the page offers is the order
  that list states.
- A document saved by "Save and add another" or "Save and return to overview"
  is followed by a redirect, so a reload cannot replay the save. One saved by
  "Save and continue" is answered on the returned request
  by the save choice, exactly as any other save: a reload of that response
  saves nothing twice, because a document already listed is not added again.
  Nothing holds the trader for a scan still running.
- A document the scan rejected holds Continue back, and so does a document the
  upload service has taken on that this notification does not list — otherwise
  the trader would carry on with a claimed document missing from the
  notification. The exit to the overview waits for neither.
- A render reuses the session the page is already showing while that session
  is still waiting for its file, carried in the refresh link and a hidden
  field, so a scan being polled does not leave a run of registrations behind.
  A render that carries no handle, and one whose session has already taken its
  file, opens a session of its own, which is what keeps two concurrent adds
  off one handle. The carried handle is looked up on the notification, not
  trusted alone, so a handle another notification opened reaches nothing.
- A form carrying a session that has already taken its file is answered by the
  upload service and never by this one, because the save buttons post the file
  straight there: the page is served with no store, and the feature's client
  bundle opens it again by its own address when the browser hands back a copy
  it kept.
- The returned query key is the trader-facing word for what they return from.
  Its value is the correlation handle, because no upload id exists when the
  session opens. The return path is relative, because the upload service
  refuses an absolute redirect outside development.
- The reason the add control is shut sits before the control it refuses, and
  the control keeps its place in the tab order so the error summary can reach
  it.
- A well-formed upload id from another journey answers 404, not 403, so the
  journey never confirms that upload exists.
- The drop zone wording matches the design system's own defaults.
- A document's file is opened with a link, not a submit, so it needs no crumb.
  A file is offered only once its scan has settled clean.
- The file is served with no cache directive of its own: no-store is on the
  page because a kept copy of it can post to a spent upload session, and a
  file carries no session, so what a cache may keep of a trader's own document
  is a question still to be settled.
- The Status tag carries a visually hidden name for the document it belongs
  to, so a screen reader hears what was checked.

## Transport

- The arrival date hint gives a fixed date showing the format, not a date tied
  to the window. The date picker's bounds and the out-of-range error police
  the window.
- The arrival details page reads the arrival window once per request and hands
  it to both the date widget and the validator, so the two cannot disagree
  across midnight. A reading with no widget takes the window as it stands.
- The port search shows the search placeholder "Select a port" in its empty
  box, in the same words as the select text that is the no-JavaScript list's
  first entry.
- The means of transport options read Air, Rail, Road and Sea, and each stores
  its reference code (AIRPLANE, RAILWAY, ROAD_VEHICLE, VESSEL).
- The transport identification hint is a lead-in and one bullet per
  alternative, so the number of choices shows at a glance.
- Remove on an added country submits the page form, so the crumb travels with
  it and no GET can trigger it. The country code rides in the button value,
  so the row pressed is the row removed however the list has been reordered
  since the page rendered.
- The status message region ships empty and the page script writes the message
  into it just after load. A live region that already holds its text when the
  document is parsed is read as ordinary page content, and Add and Remove are
  full form submits, so the message arrives with a fresh document every time.
- The added-countries list names each country rather than its code, because
  the list is the whole record of the answer the trader reads back.
- Searching the transporters list narrows it without validating or committing
  anything, and a picked row stays picked when the search leaves it on the
  list.
- The add-transporter link carries the trail, and the add form's own save
  carries it on to the transporter list, so a trader sent from
  check your answers goes on from the transporter list like any other start.
- The transit countries cap is not stated up front. The search goes when the
  last country is added, and the status message says why.
- The transit page's browser title is the short task name, "Transit countries",
  not its question heading, as the design sets it.
- The transit search's select text, "Select a country", and its empty-box
  text, "Search for a country", differ because the select asks for a choice
  and the box asks for a search.
- Countries already added stay in the transit search list, and a repeat is
  refused by name, which tells the trader more than a country quietly missing
  from the list.
- A stored transit list is checked against the page's own rules on GET, and a
  banner names any country no longer offered before Continue saves the
  filtered list.
- The transit page offers the same countries and territories as the country of
  origin page, each territory named with its country, not every code the label
  lookup resolves: GB has a label for address forms but is not offered here.
- An empty transit list is a valid answer, because the question is optional. A
  list holding a country not offered is refused: on submit as not from the
  list, on a stored answer as no longer available.
- The page names the choice once: a heading above the search box and the
  table, with the fieldset round the table carrying the same words,
  visually hidden, so a screen-reader user hears the group named and a
  sighted user reads the words once.
- The transporter list shows its facts in headed columns, with a status tag:
  green for approved, magenta for newly added. A transporter with no
  approval number reads "Not applicable" in that column.
- The list search matches name, address, approval number, type and status,
  ignoring case and accents, so a trader typing plain letters finds an
  accented name; a transporter with no approval number is matched by the
  "Not applicable" words its column shows.
- The list shows eight transporters a page, counted against every transporter
  the search found, with GOV.UK pagination under the table where more than
  eight were found. The page holds only the rows it shows, so the server owns
  the search, the paging and the pagination markup, and the browser owns none
  of them. A page link is a GET carrying the search term, the page and the
  transporter the page holds as chosen, the same links the address pickers
  carry.
- When the page holds a transporter as chosen, GOV.UK inset text between the
  search box and the table reads "Selected transporter: <name>". The held
  transporter is the `selected` value the request carries, else the saved
  answer, looked up among every listed transporter, so the inset names it on a
  page or a search that leaves its row out. It sits inside the results the
  browser swaps in, so a page move or search brings the server's inset with
  the rows. With nothing held as chosen the inset is absent.
- A notification that holds a transporter opens the transporter page on that
  transporter alone, under "Selected transporter", with Change and Remove. The
  page shows the list instead when the request carries `selected`, `search` or
  `page`, when the stored transporter is no longer available, and when the
  page shows a validation error or a refused save of the list. Change is the list's own link with the saved
  transporter's id as `selected`, so it works with JavaScript off. Remove is a
  button in the page's form that clears the transporter, logs once and
  redirects to the list with no confirmation page and no banner; a refused
  Remove shows the summary again at HTTP 500.
- A saved transporter is matched to its address book record by the record's
  id, which the answer holds, never by name. Two records the organisation
  added under one name are both listed. The list's rule for which records it
  holds lives in `listed-transporters.js`; the shared service only lists the
  shipped transporters and the ones an organisation added.
- A row's View details return is the list's own link for the page served,
  with the search term, the page, the chosen transporter and the trail, so
  Back reopens the list the trader left.
- When an add form's notification save succeeds and the address book save
  succeeds but committing the new record's id is refused, the trader lands on
  the list with the new record chosen and the "no longer available" error, and
  the one-time banner is cleared.
- A list opened through Change with no page asked for opens on the page
  holding the chosen transporter. A search opens on its first page. A page asked for that is not a
  whole number of one or more is served as the first page, whatever
  transporter is chosen, and a page past the last is served as the last, each
  logged once.
- With JavaScript the list narrows as the trader types, after a short pause:
  the page asks the server for the term and swaps in the results region it
  sends back, so the matches come from every page, start at the first and are
  paged at eight. A page link asks for its page the same way. Both send the
  transporter ticked on screen as the chosen one, so a tick not yet saved
  survives a new term and a page move. The matching letters in each shown cell
  are bold, a polite live region says how many were found, and following a
  page link moves focus to the results. The search button and Enter ask the
  server at once and post nothing. When the request fails the browser opens the
  same address as an ordinary page.
- Without JavaScript the search is a submit on the page's own form, and the
  server returns the narrowed list. The pick travels through a search in a
  hidden `selected` field, and search and save are told apart by their
  `action` value. A page link carries only the transporter the server already
  holds as chosen, because a link is a GET and cannot carry a row ticked on
  this visit and not yet saved.
- A transporter picked on one page and saved from another stays picked: the
  hidden `selected` field carries it, and a save reads the ticked radio first
  and the carried one when no radio on the page is ticked.
- A term that runs across two cells, such as an address into an approval
  number, still finds its row. No single cell holds the whole term, so
  nothing is bold.
- "Add a transporter" sits on the search row, right-aligned, above the table,
  and drops below the search on a phone. The tab order is the search box, the
  search button, "Add a transporter", then the radios.
- "Choose a transporter type" warns the trader to check the transporter list
  before adding a new transporter, to avoid duplicates. Private comes first
  and has no hint; Commercial explains the Northern Ireland condition. Its one
  button is a Continue, not a save.
- Each add form opens only for the transporter type it belongs to; opening or
  posting it for any other stored type, or none, returns the trader to the
  type question.
- The type question and the private form carry no status strip; the list and
  the commercial form do.
- A commercial transporter added by hand can only be from Northern Ireland,
  so the country is shown, not asked. It is stored in English, because it is
  an answer, not display text. A posted value other than Northern Ireland has
  been tampered with and is refused.
- The commercial form opens with the authorisation rules the list states,
  read from the list's own copy.
- The commercial form takes an authorisation number of up to 255 characters,
  the data dictionary's limit and the address book's, so the address book
  accepts any length of authorisation number this form does.
- Both add forms close the address at the country, then head the contact
  details, email before phone. Both hint the international dialling code.
- Both add forms refuse a phone number holding anything but digits, spaces
  and `+ ( ) -`, with an error giving two example numbers, before anything is
  saved. A phone number over 20 characters shows the length error instead.
- A transporter typed in by hand joins the organisation's list as New, not
  approved.
- A private transporter's country is stored as the display name and the ISO
  code, so neither persistence nor the review needs a lookup.
- Saving a complete record on either add form returns the trader to the
  transporter page, which shows the saved transporter under "Selected
  transporter", under a one-time success notification banner titled "Success"
  and reading the transporter's name — only its first letter capitalised —
  followed by "transporter added". Change then shows the list with that
  transporter as the first row, already chosen. The banner shows on that one
  view only; reloading the page, or coming back to it later, shows it with no
  banner.
- Values entered on an add form whose save was refused are shown again in
  its fields the next time the trader opens that form, until the form is
  saved or cancelled.
- Each add form's secondary "Cancel and return to dashboard" discards those
  entered values, commits nothing to the notification and takes the trader to
  the dashboard, wherever the notifications list lives. When the stored
  transporter type was not changed on the way into the form, the transporter
  chosen before the add began is still chosen. A trader who changed the
  transporter type at the type question on the way in is left with the type
  they chose and no transporter: the type question's own purge removed the
  other type's stored transporter before the add form ever opened, and
  cancelling cannot restore it.
