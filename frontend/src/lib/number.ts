/**
 * Reads a number the way people type it on a phone: "12,5", "12.5", " 1 200 ".
 * Empty is null, anything that is not a number is undefined.
 *
 * For whole numbers "1,200" and "1.200" mean one thousand two hundred; "350.4" becomes 350.
 */
export function parseNumber(text: string, { whole = false } = {}): number | null | undefined {
  let clean = text.replace(/[\s\u00a0\u202f]/g, "")
  if (clean === "") return null

  if (whole && /^\d{1,3}([.,]\d{3})+$/.test(clean)) clean = clean.replace(/[.,]/g, "")
  clean = clean.replace(",", ".")

  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(clean)) return undefined
  const value = Number(clean)
  return whole ? Math.round(value) : Math.round(value * 100) / 100
}
