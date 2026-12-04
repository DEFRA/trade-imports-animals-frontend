export const commoditySearchBox = (page, label) => page.getByLabel(label)

export const searchCommodities = async (page, label, term) => {
  await commoditySearchBox(page, label).fill(term)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
}
