import { describe, expect, it } from 'vitest'

import { cookieHeaderOf, cookieNamed, setCookiesOf } from './cookies.js'

const SESSION_COOKIE = 'sid=abc; Path=/'

describe('#cookies', () => {
  const responseWith = (setCookie) => ({ headers: { 'set-cookie': setCookie } })

  it('reads no cookies from a response that sets none', () => {
    const response = { headers: {} }

    expect(setCookiesOf(response)).toEqual([])
    expect(cookieHeaderOf(response)).toBe('')
    expect(cookieNamed(response, 'sid')).toBeUndefined()
  })

  it('reads a single set-cookie header as one cookie', () => {
    expect(setCookiesOf(responseWith(SESSION_COOKIE))).toEqual([SESSION_COOKIE])
  })

  it('finds a cookie by its exact name', () => {
    const response = responseWith(['sidecar=1; Path=/', SESSION_COOKIE])

    expect(cookieNamed(response, 'sid')).toBe(SESSION_COOKIE)
  })

  it('joins the name and value of every cookie into a request header', () => {
    const response = responseWith([SESSION_COOKIE, 'crumb=xyz; HttpOnly'])

    expect(cookieHeaderOf(response)).toBe('sid=abc; crumb=xyz')
  })
})
