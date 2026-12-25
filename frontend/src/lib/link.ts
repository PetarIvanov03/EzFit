// Links that carry a code: https://…/register#invite=… The part after # stays on the phone, it is not
// sent to the server that serves the page.

export const linkWith = (page: string, name: string, code: string) => `${location.origin}${page}#${name}=${encodeURIComponent(code)}`

export const readFromLink = (name: string) => new URLSearchParams(location.hash.slice(1)).get(name) ?? ""
