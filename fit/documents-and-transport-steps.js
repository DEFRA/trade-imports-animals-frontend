import {
  saveAndContinue,
  setUploadFile,
  values
} from './live-animals-journey.js'

export const addDocumentWithCopy = async (page, entry, documentsCopy) => {
  await page
    .getByLabel(documentsCopy.reference.label)
    .fill(entry.accompanyingDocumentReference)
  await page
    .getByLabel(documentsCopy.documentType.label)
    .selectOption(entry.accompanyingDocumentType)
  const issued = entry.accompanyingDocumentDateOfIssue
  await page
    .getByLabel(documentsCopy.dateOfIssue.label)
    .fill(`${issued.day}/${issued.month}/${issued.year}`)
  await setUploadFile(page, entry.filename)
  await page.getByRole('button', { name: documentsCopy.addAnother }).click()
}

export const chooseTransporterAndSave = async (page) => {
  await page
    .getByRole('radio', { name: values.commercialTransporter.name })
    .check()
  await saveAndContinue(page).click()
}
