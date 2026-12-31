import { configureSetBindings } from '../src/server/app/configure-set-bindings.js'
import { liveAnimalsBindings } from '../src/server/app/sets/live-animals/set-bindings.js'
import { registerSetMount } from '../src/server/app/shared/set-context.js'
import { SET_BASE, SET_ID } from '../src/server/app/sets/live-animals/set.js'

registerSetMount(SET_ID, SET_BASE)
configureSetBindings(SET_ID, liveAnimalsBindings)
