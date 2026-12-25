const wholeNumber = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 })
const oneDecimal = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 })

/** 1,240 */
export const whole = (n: number) => wholeNumber.format(n)

/** 12.5, but 12 and not 12.0 */
export const decimal = (n: number) => oneDecimal.format(n)

/** 7 h 10 min */
export function duration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = Math.round(minutes % 60)
  if (hours === 0) return `${rest} min`
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

export const plural = (n: number, one: string, many = `${one}s`) => `${whole(n)} ${n === 1 ? one : many}`
