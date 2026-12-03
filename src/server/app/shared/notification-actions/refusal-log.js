import { currentSetId } from '../set-context.js'

export const logActionRefused = (
  request,
  { journeyId, status, refusal },
  message
) => {
  request.logger.info(
    {
      setId: currentSetId(),
      journeyId,
      ...(status != null && { status }),
      refusal
    },
    message
  )
}
