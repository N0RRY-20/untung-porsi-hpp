const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
})

const preciseNumberFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 2,
})

const percentFormatter = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export function formatRupiah(value: number): string {
  if (value < 0) return `-Rp${rupiahFormatter.format(Math.abs(value))}`
  return `Rp${rupiahFormatter.format(value)}`
}

export function formatUnitPrice(value: number, unit: string): string {
  return `Rp${preciseNumberFormatter.format(value)}/${unit}`
}

export function formatMargin(value: number): string {
  return `${percentFormatter.format(value)}%`
}

export function formatTargetMargin(value: number): string {
  return `${preciseNumberFormatter.format(value)}%`
}
