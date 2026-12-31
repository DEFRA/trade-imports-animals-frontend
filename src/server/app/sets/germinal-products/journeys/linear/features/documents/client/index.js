import { createAll, FileUpload } from 'govuk-frontend'

import { initUploadForm } from './oversize-validation/submit.js'
import { reopenWhenRestoredFromHistory } from './restored-page.js'
import { startPolling } from './scan-status/poll.js'

createAll(FileUpload)

reopenWhenRestoredFromHistory()
startPolling()
initUploadForm()
