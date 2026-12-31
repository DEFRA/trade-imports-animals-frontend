export const rowsOf = (groups) => groups.flatMap((group) => group.items)

export const rowByTitle = (groups, title) =>
  rowsOf(groups).find((item) => item.title.text === title)
