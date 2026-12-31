/**
 * Builds a set's caption lookup from its caption sections.
 *
 * @param {{ id: string, pages: { id: string }[] }[]} captionSections - the
 * sections and the pages each one captions.
 * @param {{ sections: Record<string, string> }} captionCopy - the set's caption
 * copy, holding each section's name.
 * @returns {(pageId?: string) => string|undefined} the caption a page renders
 * above its heading, or undefined for a page that carries no caption.
 */
export const buildSectionCaptionLookup = (captionSections, captionCopy) => {
  const sectionIdByPageId = new Map(
    captionSections.flatMap((section) =>
      section.pages.map((page) => [page.id, section.id])
    )
  )
  return (pageId) => {
    const sectionId = sectionIdByPageId.get(pageId)
    return sectionId ? captionCopy.sections[sectionId] : undefined
  }
}
