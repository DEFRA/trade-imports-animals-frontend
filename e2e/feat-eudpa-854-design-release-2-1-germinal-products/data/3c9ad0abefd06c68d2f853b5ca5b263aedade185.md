# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: animals/e2e/germinal-products/save-buttons.spec.ts >> Germinal products Save and return to overview checks what Save and continue checks >> on Upload documents stays on the page with its refused answer's messages in the summary and inline, keeps what was entered and saves nothing
- Location: tests/animals/e2e/germinal-products/save-buttons.spec.ts:262:7

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.govuk-error-summary').filter({ has: getByRole('heading', { name: 'There is a problem' }) }).getByRole('link')
Timeout: 5000ms
- Expected  - 1
+ Received  + 1

  Array [
    "Select a document type",
    "Enter a date of issue",
-   "Upload a document",
+   "Documents cannot be uploaded at the moment. Reload the page or come back later.",
  ]

Call log:
  - Expect "toHaveText" locator('.govuk-error-summary').filter({ has: getByRole('heading', { name: 'There is a problem' }) }).getByRole('link') with timeout 5000ms
  - waiting for locator('.govuk-error-summary').filter({ has: getByRole('heading', { name: 'There is a problem' }) }).getByRole('link')
    14 × locator resolved to 3 elements

```

# Page snapshot

```yaml
- generic [ref=f9e1]:
  - link "Skip to main content" [ref=f9e2] [cursor=pointer]:
    - /url: "#main-content"
  - banner [ref=f9e3]:
    - link [ref=f9e7] [cursor=pointer]:
      - /url: https://www.gov.uk/
      - img "GOV.UK" [ref=f9e8]
    - region "Service information" [ref=f9e21]:
      - generic [ref=f9e23]:
        - link "Import notification service" [ref=f9e25] [cursor=pointer]:
          - /url: /germinal-products
        - navigation "Menu" [ref=f9e26]:
          - list [ref=f9e27]:
            - listitem [ref=f9e28]:
              - link [ref=f9e29] [cursor=pointer]:
                - /url: /germinal-products
                - strong [ref=f9e30]: Dashboard
            - listitem [ref=f9e31]:
              - link "Address book" [ref=f9e32] [cursor=pointer]:
                - /url: http://localhost:3002/address-book
            - listitem [ref=f9e33]:
              - link "Manage account" [ref=f9e34] [cursor=pointer]:
                - /url: "#"
            - listitem [ref=f9e35]:
              - link "Log out" [ref=f9e36] [cursor=pointer]:
                - /url: /auth/sign-out
  - generic [ref=f9e37]:
    - paragraph [ref=f9e39]:
      - strong [ref=f9e40]: Alpha
      - generic [ref=f9e41]:
        - text: This is a new service. Help us improve it and
        - link "give your feedback by email" [ref=f9e42] [cursor=pointer]:
          - /url: mailto:APHAServiceDesk@apha.gov.uk
        - text: .
    - paragraph [ref=f9e44]:
      - strong [ref=f9e45]:
        - generic [ref=f9e46]: "This page’s status:"
        - text: Detailing
        - generic [ref=f9e47]: .
      - generic [ref=f9e48]: We’re keeping this page. We’re still working out the detail.
    - link "Back" [ref=f9e49] [cursor=pointer]:
      - /url: /germinal-products/notifications/GBN-AG-26-ZVFCFM/transporters?from=dashboard%2Corigin%2Ccommodities%2Cimport-reason%2Cconsignment-details%2Ccommodities%2Fidentification%2Cport-of-entry
    - main [ref=f9e50]:
      - generic [ref=f9e52]:
        - generic [ref=f9e53]:
          - strong [ref=f9e54]: Draft
          - text: Germinal products - GBN-AG-26-ZVFCFM
        - generic [ref=f9e56]:
          - alert [ref=f9e59]:
            - heading "There is a problem" [level=2] [ref=f9e60]
            - list [ref=f9e62]:
              - listitem [ref=f9e63]:
                - link "Select a document type" [ref=f9e64] [cursor=pointer]:
                  - /url: "#accompanyingDocumentType"
              - listitem [ref=f9e65]:
                - link "Enter a date of issue" [ref=f9e66] [cursor=pointer]:
                  - /url: "#accompanyingDocumentDateOfIssue"
              - listitem [ref=f9e67]:
                - link "Documents cannot be uploaded at the moment. Reload the page or come back later." [ref=f9e68] [cursor=pointer]:
                  - /url: "#add-document"
          - generic [ref=f9e69]: Documents
          - heading "Upload documents" [level=1] [ref=f9e70]
          - paragraph [ref=f9e71]: You must attach an ITAHC if this consignment requires one. If you do not have it now, you can add it later. All documents should be uploaded before the consignment arrives at the UK port. Documents must be in English and you must upload all pages.
          - paragraph [ref=f9e72]: "Other documents you may need to attach include:"
          - list [ref=f9e73]:
            - listitem [ref=f9e74]: import licences or authorisations
            - listitem [ref=f9e75]: commercial documents or invoices
          - group [ref=f9e76]:
            - generic "Check which additional documents you must upload" [ref=f9e77] [cursor=pointer]
        - generic [ref=f9e78]:
          - region "File upload" [ref=f9e79]:
            - heading "File upload" [level=2] [ref=f9e81]
            - generic [ref=f9e84]:
              - generic [ref=f9e85]:
                - generic [ref=f9e86]: Document reference
                - textbox "Document reference" [ref=f9e87]: ITAHC-0001
              - generic [ref=f9e88]:
                - generic [ref=f9e89]: Document type
                - paragraph [ref=f9e90]:
                  - generic [ref=f9e91]: "Error:"
                  - text: Select a document type
                - combobox "Document type" [ref=f9e92]:
                  - option "Select one" [selected]
                  - option "ITAHC (Intra Trade Animal Health Certificate)"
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
              - generic [ref=f9e94]:
                - generic [ref=f9e95]: Date of issue
                - generic [ref=f9e96]: For example, 27/3/2026
                - paragraph [ref=f9e97]:
                  - generic [ref=f9e98]: "Error:"
                  - text: Enter a date of issue
                - generic [ref=f9e100]:
                  - textbox "Date of issue" [ref=f9e101]
                  - button "Choose date" [ref=f9e102] [cursor=pointer]
              - generic [ref=f9e108]:
                - generic [ref=f9e109]: Attachment
                - generic [ref=f9e110]:
                  - paragraph [ref=f9e111]: "Your file must be:"
                  - list [ref=f9e112]:
                    - listitem [ref=f9e113]: files that are smaller than 50MB
                    - listitem [ref=f9e114]: PDF, DOC, DOCX, JPEG, JPG, PNG, XLS or XLSX
                    - listitem [ref=f9e115]: up to a maximum of 15 files
                    - listitem [ref=f9e116]: ZIP files are not allowed for security reasons
                - button "Attachment , No file chosen Choose file or drop file" [ref=f9e118] [cursor=pointer]:
                  - generic [ref=f9e119]: No file chosen
                  - generic [ref=f9e120]: ","
                  - generic [ref=f9e121]:
                    - generic [ref=f9e122]: Choose file
                    - generic [ref=f9e123]: or drop file
              - generic [ref=f9e125]:
                - paragraph [ref=f9e126]:
                  - generic [ref=f9e127]: "Error:"
                  - text: Documents cannot be uploaded at the moment. Reload the page or come back later.
                - button "Save and add another" [disabled] [ref=f9e128] [cursor=pointer]
          - generic [ref=f9e129]:
            - button "Save and continue" [ref=f9e130] [cursor=pointer]
            - button "Save and return to overview" [ref=f9e131] [cursor=pointer]
          - paragraph [ref=f9e132]:
            - link "Cancel and return to overview" [ref=f9e133] [cursor=pointer]:
              - /url: /germinal-products/notifications/GBN-AG-26-ZVFCFM
  - contentinfo [ref=f9e135]:
    - generic [ref=f9e148]:
      - generic [ref=f9e149]:
        - heading "Support links" [level=2] [ref=f9e150]
        - list [ref=f9e151]:
          - listitem [ref=f9e152]:
            - link "Privacy" [ref=f9e153] [cursor=pointer]:
              - /url: https://www.gov.uk/help/privacy-notice
          - listitem [ref=f9e154]:
            - link "Cookies" [ref=f9e155] [cursor=pointer]:
              - /url: https://www.gov.uk/help/cookies
          - listitem [ref=f9e156]:
            - link "Accessibility statement" [ref=f9e157] [cursor=pointer]:
              - /url: https://www.gov.uk/help/accessibility-statement
        - generic [ref=f9e160]:
          - text: All content is available under the
          - link "Open Government Licence v3.0" [ref=f9e161] [cursor=pointer]:
            - /url: https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
          - text: ", except where otherwise stated"
      - link "© Crown copyright" [ref=f9e163] [cursor=pointer]:
        - /url: https://www.nationalarchives.gov.uk/information-management/re-using-public-sector-information/uk-government-licensing-framework/crown-copyright/
```

# Test source

```ts
  173 |     enterValidAnswer: ({ pages }) => pages.transitedCountries.addCountry(transitCountry),
  174 |     expectValidAnswerSaved: async ({ pages }) => {
  175 |       await expect(pages.transitedCountries.addedCountryNames).toHaveText([transitCountry]);
  176 |     },
  177 |   },
  178 |   {
  179 |     page: 'Transport details',
  180 |     pageObject: (pages) => pages.transporter,
  181 |     reach: ({ journey }) => journey.toTransporters(),
  182 |     reopen: (pages, referenceNumber) => pages.transporter.open(referenceNumber),
  183 |     refusal: {
  184 |       enterAnswer: async () => {},
  185 |       messages: [errors.transporterRequired],
  186 |       expectAnswerKept: async ({ pages }) => {
  187 |         await expect(pages.transporter.rowFor(germinalAnswers.transporter.display)).toBeVisible();
  188 |         await expect(pages.transporter.transporter(germinalAnswers.transporter.display)).not.toBeChecked();
  189 |       },
  190 |       expectNothingSaved: async ({ pages }) => {
  191 |         await expect(pages.transporter.transporter(germinalAnswers.transporter.display)).not.toBeChecked();
  192 |       },
  193 |     },
  194 |     enterValidAnswer: ({ pages }) => pages.transporter.transporter(germinalAnswers.transporter.display).check(),
  195 |     expectValidAnswerSaved: async ({ pages }) => {
  196 |       await expect(pages.transporter.transporter(germinalAnswers.transporter.display)).toBeChecked();
  197 |     },
  198 |   },
  199 |   {
  200 |     page: 'Upload documents',
  201 |     pageObject: (pages) => pages.accompanyingDocuments,
  202 |     reach: ({ journey }) => journey.toDocuments(),
  203 |     reopen: (pages, referenceNumber) => pages.accompanyingDocuments.open(referenceNumber),
  204 |     refusal: {
  205 |       enterAnswer: async ({ pages }) => {
  206 |         await pages.accompanyingDocuments.documentReference.fill(documentReference);
  207 |       },
  208 |       messages: [errors.documentTypeRequired, errors.dateOfIssueRequired, errors.documentFileRequired],
  209 |       expectAnswerKept: async ({ pages }) => {
  210 |         await expect(pages.accompanyingDocuments.documentReference).toHaveValue(documentReference);
  211 |       },
  212 |       expectNothingSaved: async ({ pages }) => {
  213 |         await expect(pages.accompanyingDocuments.addedDocumentRows).toHaveCount(0);
  214 |       },
  215 |     },
  216 |     enterValidAnswer: ({ pages }) => pages.accompanyingDocuments.uploadDocumentAndWaitForScan(germinalItahcDocument),
  217 |     expectValidAnswerSaved: async ({ pages }) => {
  218 |       await expect(pages.accompanyingDocuments.documentRow(germinalItahcDocument.reference)).toBeVisible();
  219 |     },
  220 |     slow: true,
  221 |   },
  222 | ];
  223 | 
  224 | test.describe('Germinal products Save and return to overview checks what Save and continue checks', () => {
  225 |   test('on Commodity details shows the same errors in the same order for a blank quantity, a weight of 0 and a weight over 1,000', async ({
  226 |     germinalProductsJourney,
  227 |     germinalProductsPages,
  228 |   }) => {
  229 |     const consignmentDetails = germinalProductsPages.consignmentDetails;
  230 |     await germinalProductsJourney.toConsignmentDetails([germinalCattleLine, germinalBuffaloLine]);
  231 |     await consignmentDetails.fillQuantityFor(germinalBuffaloLine, germinalCommodityAnswers.secondQuantity);
  232 |     await consignmentDetails.fillWeightFor(germinalCattleLine, '0');
  233 |     await consignmentDetails.fillWeightFor(germinalBuffaloLine, '1001');
  234 |     const expected = [details.quantityRequired, details.weightInvalid, details.weightAboveMax];
  235 | 
  236 |     await consignmentDetails.saveAndContinue.click();
  237 |     await expect(consignmentDetails.errorSummaryLinks).toHaveText(expected);
  238 |     await consignmentDetails.saveAndReturnToOverview.click();
  239 | 
  240 |     await expect(consignmentDetails.errorSummaryLinks).toHaveText(expected);
  241 |   });
  242 | 
  243 |   test('on Identification details shows the same errors in the same order for a donor over 58 characters and a collection date that is not real', async ({
  244 |     germinalProductsJourney,
  245 |     germinalProductsPages,
  246 |   }) => {
  247 |     const identification = germinalProductsPages.identification;
  248 |     await germinalProductsJourney.toIdentification();
  249 |     await identification.donor.fill(checks.tooLong);
  250 |     await identification.collectionDate.fill(checks.unrealCollectionDate);
  251 |     const expected = [GERMINAL_IDENTIFICATION.errors.donorNameOrIdMaxLength, GERMINAL_IDENTIFICATION.errors.collectionDateInvalid];
  252 | 
  253 |     await identification.saveAndContinue.click();
  254 |     await expect(identification.errorSummaryLinks).toHaveText(expected);
  255 |     await identification.saveAndReturnToOverview.click();
  256 | 
  257 |     await expect(identification.errorSummaryLinks).toHaveText(expected);
  258 |   });
  259 | 
  260 |   for (const { page, pageObject, reach, reopen, refusal, enterValidAnswer, expectValidAnswerSaved, slow } of pageCases) {
  261 |     if (refusal) {
  262 |       test(`on ${page} stays on the page with its refused answer's messages in the summary and inline, keeps what was entered and saves nothing`, async ({
  263 |         germinalProductsJourney,
  264 |         germinalProductsPages,
  265 |       }) => {
  266 |         const fixtures = { journey: germinalProductsJourney, pages: germinalProductsPages };
  267 |         const pageUnderTest = pageObject(germinalProductsPages);
  268 |         const referenceNumber = await reach(fixtures);
  269 |         await refusal.enterAnswer(fixtures);
  270 | 
  271 |         await pageUnderTest.saveAndReturnToOverview.click();
  272 | 
> 273 |         await expect(pageUnderTest.errorSummaryLinks).toHaveText(refusal.messages);
      |                                                       ^ Error: expect(locator).toHaveText(expected) failed
  274 |         for (const message of refusal.messages) {
  275 |           await expect(pageUnderTest.errorMessages.filter({ hasText: message })).toHaveCount(1);
  276 |         }
  277 |         await expect(germinalProductsPages.overview.heading).toHaveCount(0);
  278 |         await refusal.expectAnswerKept(fixtures);
  279 | 
  280 |         await reopen(germinalProductsPages, referenceNumber);
  281 |         await refusal.expectNothingSaved(fixtures);
  282 |       });
  283 |     }
  284 | 
  285 |     test(`on ${page} saves a valid answer and shows the overview`, async ({ germinalProductsJourney, germinalProductsPages }) => {
  286 |       if (slow) {
  287 |         test.slow();
  288 |       }
  289 |       const fixtures = { journey: germinalProductsJourney, pages: germinalProductsPages };
  290 |       const referenceNumber = await reach(fixtures);
  291 |       await enterValidAnswer(fixtures);
  292 | 
  293 |       await pageObject(germinalProductsPages).saveAndReturnToOverview.click();
  294 | 
  295 |       await expect(germinalProductsPages.overview.heading).toBeVisible();
  296 |       await reopen(germinalProductsPages, referenceNumber);
  297 |       await expectValidAnswerSaved(fixtures);
  298 |     });
  299 |   }
  300 | });
  301 | 
```