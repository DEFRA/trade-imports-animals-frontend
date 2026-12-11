export const setCookiesOf = (response) =>
  [response.headers['set-cookie'] ?? []].flat()

export const cookieNamed = (response, name) =>
  setCookiesOf(response).find((cookie) => cookie.startsWith(`${name}=`))

export const cookieHeaderOf = (response) =>
  setCookiesOf(response)
    .map((cookie) => cookie.split(';')[0])
    .join('; ')
