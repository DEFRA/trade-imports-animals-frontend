import {
  hiddenActionsHeading,
  removeActionCell,
  wrappingCell
} from '../../../../../../../../../common/constants/table-cells.js'
import { copyFor } from '../../../../../../../../shared/copy.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'
import { buildCommodityGroups } from '../../view-model/commodity-groups.js'
import { lineKey } from '../../search/selection/line-key.js'
import { speciesLabel } from '../../species-label.js'
import { fieldName } from '../fields.js'
import { animalLabelOf } from '../animal-label.js'
import { blankValuesFor, scopedFields } from '../identifier/fields.js'
import {
  CHOSEN_FROM_A_LIST,
  PICKED_FROM_A_CALENDAR
} from '../identifier/kinds.js'
import { dateField } from '../../../../../../../../shared/kit.js'
import { identifierCellText, identifierColumns } from '../identifier/table.js'
import {
  acceptsOneRecord,
  declaredAnimalCountOf,
  identifierCapOf,
  isAtCap,
  isIdentifiedOncePerSpecies
} from '../line-cap.js'
import { identificationCardAnchor } from './error-summary.js'

const copy = copyFor({ en, cy }).identification

const overCountTextFor = (declaredCount, label, units) =>
  declaredCount !== null && units > declaredCount
    ? copy.overCount(declaredCount, label, units, units - declaredCount)
    : null

const unitEntries = (key, label, columns, units) =>
  units.map((unit, unitIndex) => ({
    key,
    unitIndex,
    label: animalLabelOf(label, unitIndex + 1),
    cells: columns.map(([id]) => identifierCellText(unit, id)),
    removeAria: copy.removeRowAria(unitIndex + 1)
  }))

const wrappingCells = (texts) => texts.map((text) => wrappingCell({ text }))

const savedAnimalsTableOf = (columns, unitRows) => ({
  head: [
    ...wrappingCells([copy.table.animalColumn, ...columns]),
    hiddenActionsHeading(copy.table.actionsHidden)
  ],
  rows: unitRows.map((unitRow) => [
    ...wrappingCells([unitRow.label, ...unitRow.cells]),
    removeActionCell({
      action: `remove:${unitRow.key}:${unitRow.unitIndex}`,
      text: copy.removeRow,
      hiddenText: unitRow.removeAria
    })
  ])
})

const saveButtonTextFor = (cap, records) => {
  if (acceptsOneRecord(cap)) {
    return null
  }
  return cap - records === 1 ? copy.saveAndFinish : copy.saveAndAddAnother
}

const selectItemsFor = (field, chosen) => {
  if (field.kind !== CHOSEN_FROM_A_LIST) {
    return undefined
  }
  return [
    { value: '', text: copy.classificationSelectText },
    ...field.choices.map((choice) => ({
      value: choice,
      text: copy.classifications[choice],
      selected: choice === chosen
    }))
  ]
}

const datePickerFor = (field, name, value, error) =>
  field.kind === PICKED_FROM_A_CALENDAR
    ? dateField(name, {
        label: field.label,
        hint: field.hint,
        value,
        error,
        labelClasses: 'govuk-label'
      })
    : undefined

const identifierField = (field, index, values, errors) => {
  const name = fieldName(field.id, index)
  const value = values[field.id] ?? ''
  const error = errors[name]
  return {
    ...field,
    id: name,
    value,
    error,
    items: selectItemsFor(field, value),
    datePicker: datePickerFor(field, name, value, error)
  }
}

const visibleIdentifierFields = (
  atCap,
  commodityCode,
  speciesLatinName,
  index,
  values,
  errors
) =>
  atCap
    ? []
    : scopedFields(commodityCode, speciesLatinName).map((field) =>
        identifierField(field, index, values, errors)
      )

export const buildCard = (answers, line, form, errors, changeCountHref) => {
  const { index, entry } = line
  const commodityCode = entry.commodityCode
  const units = entry.animalIdentifiers ?? []
  const cap = identifierCapOf(answers, index)
  const atCap = isAtCap(cap, units.length)
  const speciesLatinName = entry.speciesLatinName
  const label = speciesLabel(entry)
  const values = form?.values ?? blankValuesFor(commodityCode, speciesLatinName)
  const columns = identifierColumns(commodityCode, speciesLatinName)
  const unitRows = unitEntries(lineKey(entry), label, columns, units)
  return {
    index,
    anchor: identificationCardAnchor(index),
    title: label,
    changeCountHref,
    counter:
      atCap || isIdentifiedOncePerSpecies(commodityCode)
        ? null
        : copy.counter(label, units.length + 1, cap),
    overCountText: overCountTextFor(
      declaredAnimalCountOf(answers, index),
      label,
      units.length
    ),
    saveButtonText: atCap ? null : saveButtonTextFor(cap, units.length),
    savedAnimalsTable: savedAnimalsTableOf(
      columns.map(([, columnLabel]) => columnLabel),
      unitRows
    ),
    hasUnits: units.length > 0,
    fields: visibleIdentifierFields(
      atCap,
      commodityCode,
      speciesLatinName,
      index,
      values,
      errors
    )
  }
}

export const buildSections = (
  answers,
  cardLines,
  forms,
  errors,
  changeCountHref
) =>
  buildCommodityGroups(cardLines).map(({ heading, lines }) => ({
    heading,
    cards: lines.map((line) =>
      buildCard(answers, line, forms.get(line.index), errors, changeCountHref)
    )
  }))
