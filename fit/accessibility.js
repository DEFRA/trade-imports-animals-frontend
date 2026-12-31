import AxeBuilder from '@axe-core/playwright'
import { expect } from '@playwright/test'

const isGovukConditionalRevealFalsePositive = (violation) =>
  violation.id === 'aria-allowed-attr' &&
  violation.nodes.every((node) =>
    /govuk-(radios|checkboxes)__input/.test(node.html)
  )

const isGovukFileUploadFalsePositive = (violation) =>
  violation.id === 'label-content-name-mismatch' &&
  violation.nodes.every((node) =>
    /class="govuk-file-upload-button[ "]/.test(node.html)
  )

/**
 * Fails when the page has a serious or critical accessibility violation.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} subject - names the page in the failure message.
 */
export const expectNoSeriousOrCriticalViolations = async (page, subject) => {
  const jsonIndent = 2
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  const blocking = results.violations
    .filter(({ impact }) => ['serious', 'critical'].includes(impact))
    .filter((violation) => !isGovukConditionalRevealFalsePositive(violation))
    .filter((violation) => !isGovukFileUploadFalsePositive(violation))

  expect(
    blocking,
    `${subject} has serious/critical accessibility violations.\nFull axe violations:\n${JSON.stringify(results.violations, null, jsonIndent)}`
  ).toEqual([])
}
