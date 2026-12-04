const formatAngkaRupiah = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
})

const formatSatuDesimal = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export function formatRupiah(nilai: number): string {
  return `Rp${formatAngkaRupiah.format(Math.round(nilai))}`
}

export function formatPersen(nilai: number): string {
  return `${formatSatuDesimal.format(nilai)}%`
}
