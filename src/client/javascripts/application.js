import {
  createAll,
  Button,
  Checkboxes,
  ErrorSummary,
  Radios,
  ServiceNavigation,
  SkipLink
} from 'govuk-frontend'
import { DatePicker } from '@ministryofjustice/frontend'
import AccessibleAutocomplete from './components/accessible-autocomplete.js'
import MultiSelectSearch from './components/multi-select-search.js'
import RegionCodePrefix from './components/region-code-prefix.js'
import StatusAnnouncer from './components/status-announcer.js'
import TransporterFilter from './components/transporter-filter.js'
import GerminalTransporterFilter from './components/germinal-transporter-filter.js'

createAll(Button)
createAll(Checkboxes)
createAll(ErrorSummary)
createAll(Radios)
createAll(ServiceNavigation)
createAll(SkipLink)
createAll(DatePicker)
createAll(AccessibleAutocomplete)
createAll(MultiSelectSearch)
createAll(RegionCodePrefix)
createAll(StatusAnnouncer)
createAll(TransporterFilter)
createAll(GerminalTransporterFilter)
