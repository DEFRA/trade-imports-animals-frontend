# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ins/e2e/features/notification-type/notification-type.spec.ts >> Germinal products notification started from the INS question >> keeping Germinal products returns to the same notification with its answers and adds no second draft
- Location: tests/ins/e2e/features/notification-type/notification-type.spec.ts:346:3

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: 2
Received: 3
```

# Page snapshot

```yaml
- generic [active] [ref=f10e1]:
  - link "Skip to main content" [ref=f10e2] [cursor=pointer]:
    - /url: "#main-content"
  - banner [ref=f10e3]:
    - link [ref=f10e7] [cursor=pointer]:
      - /url: https://www.gov.uk/
      - img "GOV.UK" [ref=f10e8]
    - region "Service information" [ref=f10e21]:
      - generic [ref=f10e23]:
        - link "Import notification service" [ref=f10e25] [cursor=pointer]:
          - /url: /germinal-products
        - navigation "Menu" [ref=f10e26]:
          - list [ref=f10e27]:
            - listitem [ref=f10e28]:
              - link [ref=f10e29] [cursor=pointer]:
                - /url: /germinal-products
                - strong [ref=f10e30]: Dashboard
            - listitem [ref=f10e31]:
              - link "Address book" [ref=f10e32] [cursor=pointer]:
                - /url: http://localhost:3002/address-book
            - listitem [ref=f10e33]:
              - link "Manage account" [ref=f10e34] [cursor=pointer]:
                - /url: "#"
            - listitem [ref=f10e35]:
              - link "Log out" [ref=f10e36] [cursor=pointer]:
                - /url: /auth/sign-out
  - generic [ref=f10e37]:
    - paragraph [ref=f10e39]:
      - strong [ref=f10e40]: Alpha
      - generic [ref=f10e41]:
        - text: This is a new service. Help us improve it and
        - link "give your feedback by email" [ref=f10e42] [cursor=pointer]:
          - /url: mailto:APHAServiceDesk@apha.gov.uk
        - text: .
    - paragraph [ref=f10e44]:
      - strong [ref=f10e45]:
        - generic [ref=f10e46]: "This page’s status:"
        - text: Exploring
        - generic [ref=f10e47]: .
      - generic [ref=f10e48]: This page is an early idea. It may change a lot or be removed.
    - main [ref=f10e49]:
      - generic [ref=f10e51]:
        - generic [ref=f10e52]: Dashboard
        - heading "Import notification service" [level=1] [ref=f10e53]
        - paragraph [ref=f10e54]: Use this service to tell the authorities about germinal products you are importing. You will answer a short set of questions about the consignment, then submit your notification.
        - button "Start a new notification" [ref=f10e56] [cursor=pointer]
        - heading "Your notifications" [level=2] [ref=f10e59]
        - generic [ref=f10e60]:
          - complementary "Filter notifications" [ref=f10e62]:
            - heading "Filter notifications" [level=3] [ref=f10e63]
            - generic [ref=f10e64]:
              - generic [ref=f10e65]:
                - generic [ref=f10e66]: Keyword or reference
                - textbox "Keyword or reference" [ref=f10e67]
              - button "Search" [ref=f10e68] [cursor=pointer]
          - generic [ref=f10e69]:
            - generic [ref=f10e70]:
              - paragraph [ref=f10e71]: Showing 1 to 3 of 3 Results
              - generic [ref=f10e72]:
                - generic [ref=f10e73]:
                  - generic [ref=f10e74]: Sort by
                  - combobox "Sort by" [ref=f10e75]:
                    - option "Arrival (newest to oldest)" [selected]
                    - option "Arrival (oldest to newest)"
                    - option "Date created (newest to oldest)"
                    - option "Date created (oldest to newest)"
                - button "Update sort" [ref=f10e76] [cursor=pointer]
            - generic [ref=f10e77]:
              - generic [ref=f10e78]:
                - heading "GBN-AG-26-5NX9TG" [level=3] [ref=f10e79]
                - list [ref=f10e80]:
                  - listitem [ref=f10e81]:
                    - link "Resume notification GBN-AG-26-5NX9TG" [ref=f10e82] [cursor=pointer]:
                      - /url: /germinal-products/notifications/GBN-AG-26-5NX9TG
                      - text: Resume
                      - generic [ref=f10e83]: notification GBN-AG-26-5NX9TG
                  - listitem [ref=f10e84]:
                    - button "Copy as new notification GBN-AG-26-5NX9TG" [ref=f10e86] [cursor=pointer]:
                      - text: Copy as new
                      - generic [ref=f10e87]: notification GBN-AG-26-5NX9TG
                  - listitem [ref=f10e88]:
                    - link "Delete notification GBN-AG-26-5NX9TG" [ref=f10e89] [cursor=pointer]:
                      - /url: /germinal-products/notifications/GBN-AG-26-5NX9TG/delete
                      - text: Delete
                      - generic [ref=f10e90]: notification GBN-AG-26-5NX9TG
              - generic [ref=f10e91]:
                - generic [ref=f10e92]:
                  - generic [ref=f10e93]:
                    - term [ref=f10e94]: Commodity
                    - definition
                  - generic [ref=f10e95]:
                    - term [ref=f10e96]: Origin
                    - definition
                  - generic [ref=f10e97]:
                    - term [ref=f10e98]: Arrival at destination
                    - definition
                - generic [ref=f10e99]:
                  - generic [ref=f10e100]:
                    - term [ref=f10e101]: Consignee
                    - definition
                  - generic [ref=f10e102]:
                    - term [ref=f10e103]: Consignor
                    - definition
                  - generic [ref=f10e104]:
                    - term [ref=f10e105]: Status
                    - definition [ref=f10e106]:
                      - strong [ref=f10e107]: Draft
                - generic [ref=f10e108]:
                  - generic [ref=f10e109]:
                    - term [ref=f10e110]: Date created
                    - definition [ref=f10e111]: 1 Dec 2026
                  - generic [ref=f10e112]:
                    - term [ref=f10e113]: Date submitted
                    - definition
            - generic [ref=f10e114]:
              - generic [ref=f10e115]:
                - heading "GBN-AG-26-2031GF" [level=3] [ref=f10e116]
                - list [ref=f10e117]:
                  - listitem [ref=f10e118]:
                    - link "Resume notification GBN-AG-26-2031GF" [ref=f10e119] [cursor=pointer]:
                      - /url: /germinal-products/notifications/GBN-AG-26-2031GF
                      - text: Resume
                      - generic [ref=f10e120]: notification GBN-AG-26-2031GF
                  - listitem [ref=f10e121]:
                    - button "Copy as new notification GBN-AG-26-2031GF" [ref=f10e123] [cursor=pointer]:
                      - text: Copy as new
                      - generic [ref=f10e124]: notification GBN-AG-26-2031GF
                  - listitem [ref=f10e125]:
                    - link "Delete notification GBN-AG-26-2031GF" [ref=f10e126] [cursor=pointer]:
                      - /url: /germinal-products/notifications/GBN-AG-26-2031GF/delete
                      - text: Delete
                      - generic [ref=f10e127]: notification GBN-AG-26-2031GF
              - generic [ref=f10e128]:
                - generic [ref=f10e129]:
                  - generic [ref=f10e130]:
                    - term [ref=f10e131]: Commodity
                    - definition
                  - generic [ref=f10e132]:
                    - term [ref=f10e133]: Origin
                    - definition [ref=f10e134]: France
                  - generic [ref=f10e135]:
                    - term [ref=f10e136]: Arrival at destination
                    - definition
                - generic [ref=f10e137]:
                  - generic [ref=f10e138]:
                    - term [ref=f10e139]: Consignee
                    - definition
                  - generic [ref=f10e140]:
                    - term [ref=f10e141]: Consignor
                    - definition
                  - generic [ref=f10e142]:
                    - term [ref=f10e143]: Status
                    - definition [ref=f10e144]:
                      - strong [ref=f10e145]: Draft
                - generic [ref=f10e146]:
                  - generic [ref=f10e147]:
                    - term [ref=f10e148]: Date created
                    - definition [ref=f10e149]: 1 Dec 2026
                  - generic [ref=f10e150]:
                    - term [ref=f10e151]: Date submitted
                    - definition
            - generic [ref=f10e152]:
              - generic [ref=f10e153]:
                - heading "GBN-AG-26-S35KHD" [level=3] [ref=f10e154]
                - list [ref=f10e155]:
                  - listitem [ref=f10e156]:
                    - link "Resume notification GBN-AG-26-S35KHD" [ref=f10e157] [cursor=pointer]:
                      - /url: /germinal-products/notifications/GBN-AG-26-S35KHD
                      - text: Resume
                      - generic [ref=f10e158]: notification GBN-AG-26-S35KHD
                  - listitem [ref=f10e159]:
                    - button "Copy as new notification GBN-AG-26-S35KHD" [ref=f10e161] [cursor=pointer]:
                      - text: Copy as new
                      - generic [ref=f10e162]: notification GBN-AG-26-S35KHD
                  - listitem [ref=f10e163]:
                    - link "Delete notification GBN-AG-26-S35KHD" [ref=f10e164] [cursor=pointer]:
                      - /url: /germinal-products/notifications/GBN-AG-26-S35KHD/delete
                      - text: Delete
                      - generic [ref=f10e165]: notification GBN-AG-26-S35KHD
              - generic [ref=f10e166]:
                - generic [ref=f10e167]:
                  - generic [ref=f10e168]:
                    - term [ref=f10e169]: Commodity
                    - definition
                  - generic [ref=f10e170]:
                    - term [ref=f10e171]: Origin
                    - definition
                  - generic [ref=f10e172]:
                    - term [ref=f10e173]: Arrival at destination
                    - definition
                - generic [ref=f10e174]:
                  - generic [ref=f10e175]:
                    - term [ref=f10e176]: Consignee
                    - definition
                  - generic [ref=f10e177]:
                    - term [ref=f10e178]: Consignor
                    - definition
                  - generic [ref=f10e179]:
                    - term [ref=f10e180]: Status
                    - definition [ref=f10e181]:
                      - strong [ref=f10e182]: Draft
                - generic [ref=f10e183]:
                  - generic [ref=f10e184]:
                    - term [ref=f10e185]: Date created
                    - definition [ref=f10e186]: 1 Dec 2026
                  - generic [ref=f10e187]:
                    - term [ref=f10e188]: Date submitted
                    - definition
  - contentinfo [ref=f10e189]:
    - generic [ref=f10e202]:
      - generic [ref=f10e203]:
        - heading "Support links" [level=2] [ref=f10e204]
        - list [ref=f10e205]:
          - listitem [ref=f10e206]:
            - link "Privacy" [ref=f10e207] [cursor=pointer]:
              - /url: https://www.gov.uk/help/privacy-notice
          - listitem [ref=f10e208]:
            - link "Cookies" [ref=f10e209] [cursor=pointer]:
              - /url: https://www.gov.uk/help/cookies
          - listitem [ref=f10e210]:
            - link "Accessibility statement" [ref=f10e211] [cursor=pointer]:
              - /url: https://www.gov.uk/help/accessibility-statement
        - generic [ref=f10e214]:
          - text: All content is available under the
          - link "Open Government Licence v3.0" [ref=f10e215] [cursor=pointer]:
            - /url: https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
          - text: ", except where otherwise stated"
      - link "© Crown copyright" [ref=f10e217] [cursor=pointer]:
        - /url: https://www.nationalarchives.gov.uk/information-management/re-using-public-sector-information/uk-government-licensing-framework/crown-copyright/
```

# Test source

```ts
  272 |     test.slow();
  273 |     await animalsJourney.toInsTypeQuestionFromNewLiveAnimalsOrigin(insPages.notificationType);
  274 | 
  275 |     await insPages.dashboard.open();
  276 |     await insPages.dashboard.btnCreateNew.click();
  277 | 
  278 |     await expect(insPages.notificationType.heading).toBeVisible();
  279 |     await expectOptionsListedInOrderAndUnselected(insPages.notificationType);
  280 |   });
  281 | 
  282 |   test('signing in to the INS again on the way back still lands on the question with Live animals chosen', async ({
  283 |     insPages,
  284 |     animalsJourney,
  285 |     pages,
  286 |   }) => {
  287 |     test.slow();
  288 |     const insBaseUrl = requireBaseUrl('TRADE_IMPORTS_INS_FRONTEND_BASE_URL');
  289 |     await animalsJourney.startNotificationFromInsTypeQuestion(insPages.notificationType, LIVE_ANIMALS);
  290 |     const insNavigations = recordMainFrameNavigationPaths(pages.page, originOf('TRADE_IMPORTS_INS_FRONTEND_BASE_URL'));
  291 |     await clearAuthCookieFor(pages.page.context(), 'ins', insBaseUrl);
  292 | 
  293 |     await animalsJourney.backToInsTypeQuestion();
  294 | 
  295 |     await expect(insPages.notificationType.heading).toBeVisible();
  296 |     await expect(insPages.notificationType.option(LIVE_ANIMALS.label)).toBeChecked();
  297 |     expect(insNavigations).toEqual([
  298 |       insPages.notificationType.expectedUrl,
  299 |       SIGN_IN_PATH,
  300 |       SIGN_IN_CALLBACK_PATH,
  301 |       insPages.notificationType.expectedUrl,
  302 |     ]);
  303 |   });
  304 | 
  305 |   test('signing in to the animals service again on the way back still lands on the same notification origin page', async ({
  306 |     insPages,
  307 |     animalsPages,
  308 |     animalsJourney,
  309 |     pages,
  310 |   }) => {
  311 |     test.slow();
  312 |     const animalsBaseUrl = requireBaseUrl('TRADE_IMPORTS_ANIMALS_FRONTEND_BASE_URL');
  313 |     const reference = await animalsJourney.toInsTypeQuestionFromNewLiveAnimalsOrigin(insPages.notificationType);
  314 |     const animalsNavigations = recordMainFrameNavigationPaths(pages.page, originOf('TRADE_IMPORTS_ANIMALS_FRONTEND_BASE_URL'));
  315 |     await clearAuthCookieFor(pages.page.context(), 'animals', animalsBaseUrl);
  316 | 
  317 |     await insPages.notificationType.continueToService();
  318 | 
  319 |     await expect(animalsPages.originOfImport.heading).toBeVisible();
  320 |     expect(animalsNavigations).toEqual([
  321 |       animalsPages.originOfImport.expectedUrl(reference),
  322 |       SIGN_IN_PATH,
  323 |       SIGN_IN_CALLBACK_PATH,
  324 |       animalsPages.originOfImport.expectedUrl(reference),
  325 |     ]);
  326 |   });
  327 | });
  328 | 
  329 | test.describe('Germinal products notification started from the INS question', { tag: '@animals-frontend' }, () => {
  330 |   test('Back from origin opens the INS question with Germinal products chosen alone', async ({
  331 |     insPages,
  332 |     germinalProductsJourney,
  333 |     pages,
  334 |   }) => {
  335 |     test.slow();
  336 |     await germinalProductsJourney.toInsTypeQuestionFromNewGerminalProductsOrigin(insPages.notificationType);
  337 | 
  338 |     await expect(pages.page).toHaveURL(
  339 |       (url) => url.origin === originOf('TRADE_IMPORTS_INS_FRONTEND_BASE_URL') && url.pathname === insPages.notificationType.expectedUrl,
  340 |     );
  341 |     await expect(insPages.notificationType.heading).toBeVisible();
  342 |     await expect(insPages.notificationType.checkedOptions).toHaveCount(1);
  343 |     await expect(insPages.notificationType.option(GERMINAL_PRODUCTS.label)).toBeChecked();
  344 |   });
  345 | 
  346 |   test('keeping Germinal products returns to the same notification with its answers and adds no second draft', async ({
  347 |     insPages,
  348 |     germinalProductsPages,
  349 |     germinalProductsJourney,
  350 |     pages,
  351 |   }) => {
  352 |     test.slow();
  353 |     const reference = await germinalProductsJourney.toInsTypeQuestionFromAnsweredGerminalProductsNotification(insPages.notificationType);
  354 |     await germinalProductsJourney.toNotificationList();
  355 |     const draftsBefore = (await germinalProductsPages.dashboard.getResultsRange())?.total;
  356 |     await germinalProductsJourney.reopenInsTypeQuestionFromOrigin(reference);
  357 |     const animalsNavigations = recordMainFrameNavigationPaths(pages.page, originOf('TRADE_IMPORTS_ANIMALS_FRONTEND_BASE_URL'));
  358 | 
  359 |     await insPages.notificationType.continueToService();
  360 | 
  361 |     await expect(pages.page).toHaveURL(
  362 |       (url) =>
  363 |         url.origin === originOf('TRADE_IMPORTS_ANIMALS_FRONTEND_BASE_URL') &&
  364 |         url.pathname === germinalProductsPages.originOfImport.expectedUrl(reference),
  365 |     );
  366 |     await expect(germinalProductsPages.originOfImport.heading).toBeVisible();
  367 |     await expect(germinalProductsPages.originOfImport.statusTag).toHaveText('Draft');
  368 |     await expect(germinalProductsPages.originOfImport.notificationReference).toContainText(reference);
  369 |     await expect(germinalProductsPages.originOfImport.country.field).toHaveValue(MANDATORY_ANSWERS.countryCode.display);
  370 |     expect(animalsNavigations).toEqual([germinalProductsPages.originOfImport.expectedUrl(reference)]);
  371 |     await germinalProductsJourney.toNotificationList();
> 372 |     expect((await germinalProductsPages.dashboard.getResultsRange())?.total).toBe(draftsBefore);
      |                                                                              ^ Error: expect(received).toBe(expected) // Object.is equality
  373 |   });
  374 | 
  375 |   test(`choosing ${PLANTS_FOR_PLANTING.label} instead opens a new plants draft and leaves the germinal products notification with its reference, Draft status and answers`, async ({
  376 |     insPages,
  377 |     germinalProductsPages,
  378 |     germinalProductsJourney,
  379 |     plantsPages,
  380 |     plantsJourney,
  381 |   }) => {
  382 |     test.slow();
  383 |     const germinalReference = await germinalProductsJourney.toInsTypeQuestionFromAnsweredGerminalProductsNotification(
  384 |       insPages.notificationType,
  385 |     );
  386 |     await expect(insPages.notificationType.option(GERMINAL_PRODUCTS.label)).toBeChecked();
  387 | 
  388 |     await insPages.notificationType.chooseNotificationType(PLANTS_FOR_PLANTING);
  389 | 
  390 |     await expect(plantsPages.commodityType.heading).toBeVisible();
  391 |     const plantsReference = await plantsJourney.recordReferenceOfCommodityTypePage();
  392 |     expect(plantsReference).toMatch(PLANTS_REFERENCE);
  393 |     expect(plantsReference).not.toBe(germinalReference);
  394 |     await germinalProductsPages.dashboard.open();
  395 |     await germinalProductsPages.dashboard.searchForReference(germinalReference);
  396 |     await expect(germinalProductsPages.dashboard.notificationCard(germinalReference)).toBeVisible();
  397 |     await expect(germinalProductsPages.dashboard.cardStatusTag(germinalReference)).toHaveText('Draft');
  398 |     await germinalProductsPages.overview.open(germinalReference);
  399 |     await expect(germinalProductsPages.overview.taskStatus(ORIGIN_TASK)).toHaveText('Complete');
  400 |     await germinalProductsPages.originOfImport.open(germinalReference);
  401 |     await expect(germinalProductsPages.originOfImport.country.field).toHaveValue(MANDATORY_ANSWERS.countryCode.display);
  402 |   });
  403 | });
  404 | 
```