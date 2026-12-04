import { randomUUID } from 'node:crypto'

/**
 * Signs in via the stub-auth route (see server/auth/stub-sign-in.js) - no
 * real Defra ID stub involved, only reachable when STUB_MODE=true.
 */
export async function signIn(page, { organisationId = 'stub-org-1' } = {}) {
  await page.goto(
    `/auth/stub-sign-in?organisationId=${encodeURIComponent(organisationId)}`
  )
}

/**
 * Signs a test in as an organisation no other test shares, so a transporter
 * it adds is the only one newest in its own store.
 *
 * @param {import('@playwright/test').Page} page
 */
export const signInWithOwnTransporterStore = (page) =>
  signIn(page, { organisationId: `fit-${randomUUID()}` })
