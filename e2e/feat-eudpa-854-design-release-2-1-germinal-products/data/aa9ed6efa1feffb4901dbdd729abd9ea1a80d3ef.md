# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: animals/e2e/pages/notification-view-states.spec.ts >> Notification view states >> a notification submitted with its health certificate uploaded >> is headed by a green Submitted tag
- Location: tests/animals/e2e/pages/notification-view-states.spec.ts:241:7

# Error details

```
Test timeout of 30000ms exceeded while running "beforeEach" hook.
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - link "Skip to main content" [ref=e2] [cursor=pointer]:
    - /url: "#main-content"
  - banner [ref=e3]:
    - link [ref=e7] [cursor=pointer]:
      - /url: https://www.gov.uk/
      - img "GOV.UK" [ref=e8]
    - region "Service information" [ref=e21]:
      - generic [ref=e23]:
        - link "Import notification service" [ref=e25] [cursor=pointer]:
          - /url: /live-animals
        - navigation "Menu" [ref=e26]:
          - list [ref=e27]:
            - listitem [ref=e28]:
              - link [ref=e29] [cursor=pointer]:
                - /url: /live-animals
                - strong [ref=e30]: Dashboard
            - listitem [ref=e31]:
              - link "Address book" [ref=e32] [cursor=pointer]:
                - /url: http://localhost:3002/address-book
            - listitem [ref=e33]:
              - link "Manage account" [ref=e34] [cursor=pointer]:
                - /url: "#"
            - listitem [ref=e35]:
              - link "Log out" [ref=e36] [cursor=pointer]:
                - /url: /auth/sign-out
  - generic [ref=e37]:
    - paragraph [ref=e39]:
      - strong [ref=e40]: Alpha
      - generic [ref=e41]:
        - text: This is a new service. Help us improve it and
        - link "give your feedback by email" [ref=e42] [cursor=pointer]:
          - /url: mailto:APHAServiceDesk@apha.gov.uk
        - text: .
    - paragraph [ref=e44]:
      - strong [ref=e45]:
        - generic [ref=e46]: "This page’s status:"
        - text: Agreed
        - generic [ref=e47]: .
      - generic [ref=e48]: Users and the business have agreed this page. Changes need a reason.
    - link "Back" [ref=e49] [cursor=pointer]:
      - /url: /live-animals/notifications/GBN-AG-26-7X8QSV
    - main [ref=e50]:
      - generic [ref=e52]:
        - generic [ref=e53]:
          - strong [ref=e54]: Draft
          - text: GBN-AG-26-7X8QSV
        - generic [ref=e56]:
          - alert [ref=e59]:
            - heading "There is a problem" [level=2] [ref=e60]
            - list [ref=e62]:
              - listitem [ref=e63]:
                - link "Documents cannot be uploaded at the moment. Reload the page or come back later." [ref=e64] [cursor=pointer]:
                  - /url: "#add-document"
          - generic [ref=e65]: Documents
          - heading "Upload documents" [level=1] [ref=e66]
          - paragraph [ref=e67]: You must attach an ITAHC if this consignment requires one. If you do not have it now, you can add it later. All documents should be uploaded before the consignment arrives at the UK port. Documents must be in English and you must upload all pages.
          - paragraph [ref=e68]: "Other documents you may need to attach include:"
          - list [ref=e69]:
            - listitem [ref=e70]: import licences or authorisations
            - listitem [ref=e71]: commercial documents or invoices
          - group [ref=e72]:
            - generic "Check which additional documents you must upload" [ref=e73] [cursor=pointer]
        - generic [ref=e74]:
          - region "File upload" [ref=e75]:
            - heading "File upload" [level=2] [ref=e77]
            - generic [ref=e80]:
              - generic [ref=e81]:
                - generic [ref=e82]: Document reference
                - textbox "Document reference" [ref=e83]: GBHC1234567890
              - generic [ref=e84]:
                - generic [ref=e85]: Document type
                - combobox "Document type" [ref=e86]:
                  - option "Select one"
                  - option "ITAHC (Intra Trade Animal Health Certificate)" [selected]
                  - option "Other veterinary certificate / veterinary declaration"
                  - option "Self-declaration"
                  - option "Journey log"
                  - option "Import permit / authorisation"
                  - option "CITES permit/certificate"
                  - option "Air waybill"
                  - option "Sea waybill"
                  - option "Rail waybill"
                  - option "Bill of lading"
                  - option "Commercial invoice"
                  - option "Packing list / species list"
                  - option "Other supporting documents"
              - generic [ref=e88]:
                - generic [ref=e89]: Date of issue
                - generic [ref=e90]: For example, 27/3/2026
                - generic [ref=e92]:
                  - textbox "Date of issue" [active] [ref=e93]: 03/01/2026
                  - button "Choose date" [ref=e94] [cursor=pointer]
              - generic [ref=e100]:
                - generic [ref=e101]: Attachment
                - generic [ref=e102]:
                  - paragraph [ref=e103]: "Your file must be:"
                  - list [ref=e104]:
                    - listitem [ref=e105]: files that are smaller than 50MB
                    - listitem [ref=e106]: PDF, DOC, DOCX, JPEG, JPG, PNG, XLS or XLSX
                    - listitem [ref=e107]: up to a maximum of 15 files
                    - listitem [ref=e108]: ZIP files are not allowed for security reasons
                - button "Attachment , safe-file-1kb.pdf Choose file or drop file" [ref=e110] [cursor=pointer]:
                  - generic [ref=e111]: safe-file-1kb.pdf
                  - generic [ref=e112]: ","
                  - generic [ref=e113]:
                    - generic [ref=e114]: Choose file
                    - generic [ref=e115]: or drop file
              - generic [ref=e117]:
                - paragraph [ref=e118]:
                  - generic [ref=e119]: "Error:"
                  - text: Documents cannot be uploaded at the moment. Reload the page or come back later.
                - button "Save and add another" [disabled] [ref=e120] [cursor=pointer]
          - generic [ref=e121]:
            - button "Save and continue" [ref=e122] [cursor=pointer]
            - button "Save and return to overview" [ref=e123] [cursor=pointer]
          - paragraph [ref=e124]:
            - link "Cancel and return to overview" [ref=e125] [cursor=pointer]:
              - /url: /live-animals/notifications/GBN-AG-26-7X8QSV
  - contentinfo [ref=e127]:
    - generic [ref=e140]:
      - generic [ref=e141]:
        - heading "Support links" [level=2] [ref=e142]
        - list [ref=e143]:
          - listitem [ref=e144]:
            - link "Privacy" [ref=e145] [cursor=pointer]:
              - /url: https://www.gov.uk/help/privacy-notice
          - listitem [ref=e146]:
            - link "Cookies" [ref=e147] [cursor=pointer]:
              - /url: https://www.gov.uk/help/cookies
          - listitem [ref=e148]:
            - link "Accessibility statement" [ref=e149] [cursor=pointer]:
              - /url: https://www.gov.uk/help/accessibility-statement
        - generic [ref=e152]:
          - text: All content is available under the
          - link "Open Government Licence v3.0" [ref=e153] [cursor=pointer]:
            - /url: https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
          - text: ", except where otherwise stated"
      - link "© Crown copyright" [ref=e155] [cursor=pointer]:
        - /url: https://www.nationalarchives.gov.uk/information-management/re-using-public-sector-information/uk-government-licensing-framework/crown-copyright/
```

# Test source

```ts
  136 | 
  137 |     test('ends with Continue, Cancel amend and Delete', async ({ animalsPages }) => {
  138 |       await expect(animalsPages.notificationView.endControls).toHaveText(['Continue', 'Cancel amend', 'Delete']);
  139 |     });
  140 | 
  141 |     test('Cancel amend opens the cancel-amendment confirmation', async ({ animalsPages }) => {
  142 |       await animalsPages.notificationView.btnCancelAmend.click();
  143 | 
  144 |       await expect(animalsPages.notificationCancelAmend.heading).toBeVisible();
  145 |     });
  146 | 
  147 |     test('Delete on an amendment review opens the delete confirmation', async ({ animalsPages }) => {
  148 |       await expectDeleteOpensConfirmation(animalsPages);
  149 |     });
  150 |   });
  151 | 
  152 |   test.describe('SUBMITTED', () => {
  153 |     test.beforeEach(async ({ animalsSeededJourney, animalsPages, animalsNotificationActions, journeyContext }) => {
  154 |       await animalsSeededJourney.createSubmittedWithItahcUploadedInUi(animalsPages);
  155 |       await animalsNotificationActions.toNotificationView(journeyContext.referenceNumber);
  156 |     });
  157 | 
  158 |     test('is headed by its reference with no status bar and a title naming the reference', async ({
  159 |       pages,
  160 |       animalsPages,
  161 |       journeyContext,
  162 |     }) => {
  163 |       const { viewHeader } = animalsPages.notificationView;
  164 |       await expect(pages.page).toHaveURL(animalsPages.notificationView.expectedUrlPattern(journeyContext.referenceNumber));
  165 |       await expect(viewHeader.reference).toHaveText(journeyContext.referenceNumber);
  166 |       await expect(animalsPages.notificationView.journeyStrip).toHaveCount(0);
  167 |       await expect(pages.page).toHaveTitle(`${journeyContext.referenceNumber} - Import notification service - GOV.UK`);
  168 |     });
  169 | 
  170 |     test('styles Amend this notification as primary, Copy as new as secondary and Delete as warning', async ({ animalsPages }) => {
  171 |       const { viewHeader, btnCancelAmend } = animalsPages.notificationView;
  172 |       await expect(viewHeader.btnAmend).not.toHaveClass(/govuk-button--secondary/);
  173 |       await expect(viewHeader.btnCopy).toHaveClass(/govuk-button--secondary/);
  174 |       await expect(viewHeader.btnDelete).toHaveClass(/govuk-button--warning/);
  175 |       await expect(btnCancelAmend).toHaveCount(0);
  176 |     });
  177 | 
  178 |     test('Amend this notification opens the amend confirmation page with the notification still Submitted, and confirming there shows it being amended', async ({
  179 |       animalsPages,
  180 |     }) => {
  181 |       await animalsPages.notificationView.viewHeader.btnAmend.click();
  182 | 
  183 |       await expect(animalsPages.notificationAmend.heading).toBeVisible();
  184 |       await expect(animalsPages.notificationView.statusTag).toHaveText('Submitted');
  185 | 
  186 |       await animalsPages.notificationAmend.confirmAmend.click();
  187 | 
  188 |       await expect(animalsPages.notificationView.statusTag).toHaveText('Amend');
  189 |     });
  190 | 
  191 |     test('Delete opens the delete confirmation', async ({ animalsPages }) => {
  192 |       await expectDeleteOpensConfirmation(animalsPages);
  193 |     });
  194 | 
  195 |     test('shows the import reference numbers as text with the warning and no Copy button', async ({ animalsPages, journeyContext }) => {
  196 |       await expectImportReferencesAsText(animalsPages.notificationView.viewHeader, {
  197 |         referenceNumber: journeyContext.referenceNumber,
  198 |         customsDocumentCode: 'C640',
  199 |       });
  200 |     });
  201 | 
  202 |     test('copies the submitted notification to a new draft', async ({ animalsPages, journeyContext }) => {
  203 |       const originalReferenceNumber = journeyContext.referenceNumber;
  204 |       await animalsPages.notificationView.viewHeader.btnCopy.click();
  205 | 
  206 |       await animalsPages.overview.heading.waitFor();
  207 |       const copiedReferenceNumber = (await animalsPages.notificationView.journeyStrip.textContent())?.match(REFERENCE_NUMBER_PATTERN)?.[0];
  208 |       expect(copiedReferenceNumber).toMatch(EXACT_REFERENCE_NUMBER_PATTERN);
  209 |       expect(copiedReferenceNumber).not.toEqual(originalReferenceNumber);
  210 |     });
  211 | 
  212 |     test("shows the uploaded health certificate's type on the Document 1 card", async ({ animalsPages }) => {
  213 |       await expect(animalsPages.notificationView.documentCard(1)).toContainText(ITAHC_DOCUMENT_TYPE_LABEL);
  214 |     });
  215 | 
  216 |     test('still renders the recorded answers after submission', async ({ animalsPages }) => {
  217 |       await expect(animalsPages.notificationView.originOfImportCard).toContainText('France');
  218 |       await expect(animalsPages.notificationView.speciesBlock(commodityLines.cattle)).toBeVisible();
  219 |     });
  220 |   });
  221 | 
  222 |   const submittedSetUps = [
  223 |     {
  224 |       name: 'with its health certificate uploaded',
  225 |       setUp: (animalsSeededJourney: AnimalsSeededJourney, animalsPages: AnimalsPages) =>
  226 |         animalsSeededJourney.createSubmittedWithItahcUploadedInUi(animalsPages),
  227 |     },
  228 |     {
  229 |       name: 'without its health certificate',
  230 |       setUp: (animalsSeededJourney: AnimalsSeededJourney) => animalsSeededJourney.createSubmittedNotification(),
  231 |     },
  232 |   ];
  233 | 
  234 |   for (const { name, setUp } of submittedSetUps) {
  235 |     test.describe(`a notification submitted ${name}`, () => {
> 236 |       test.beforeEach(async ({ animalsSeededJourney, animalsPages, animalsNotificationActions, journeyContext }) => {
      |            ^ Test timeout of 30000ms exceeded while running "beforeEach" hook.
  237 |         await setUp(animalsSeededJourney, animalsPages);
  238 |         await animalsNotificationActions.toNotificationView(journeyContext.referenceNumber);
  239 |       });
  240 | 
  241 |       test('is headed by a green Submitted tag', async ({ animalsPages }) => {
  242 |         const { statusTag } = animalsPages.notificationView.viewHeader;
  243 |         await expect(statusTag).toHaveText('Submitted');
  244 |         await expect(statusTag).toHaveClass(/govuk-tag--green/);
  245 |       });
  246 | 
  247 |       test('dates the notification with the service day it was submitted and shows the same date after a reload', async ({
  248 |         pages,
  249 |         animalsPages,
  250 |       }) => {
  251 |         const { dateSubmitted } = animalsPages.notificationView.viewHeader;
  252 |         await expect(dateSubmitted).toHaveText(new RegExp(`^Date submitted: ${todayOrYesterdayServiceDisplayDatePattern()}$`));
  253 |         const shown = await dateSubmitted.textContent();
  254 | 
  255 |         await pages.page.reload();
  256 | 
  257 |         await expect(dateSubmitted).toHaveText(shown ?? '');
  258 |       });
  259 | 
  260 |       test('offers exactly Amend this notification, Copy as new and Delete', async ({ pages }) => {
  261 |         await expect(pages.page.getByRole('main').getByRole('button')).toHaveText(['Amend this notification', 'Copy as new', 'Delete']);
  262 |       });
  263 |     });
  264 |   }
  265 | 
  266 |   test.describe('a notification that does not exist', () => {
  267 |     test('opening its view shows the standard page not found', async ({ pages, animalsPages }) => {
  268 |       await animalsPages.notificationView.open('GBN-AG-00-AAAAAA', { waitForReview: false });
  269 | 
  270 |       await expectPageNotFound(pages.page);
  271 |     });
  272 |   });
  273 | });
  274 | 
```