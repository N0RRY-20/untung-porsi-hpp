import {
  formatMargin,
  formatRupiah,
  formatTargetMargin,
} from '#/features/kalkulator/format'

export type MarginTone = 'healthy' | 'thin' | 'risk'

export type MarginStatus = {
  label: string
  tone: MarginTone
}

export type RingkasanInput = {
  recipeName: string
  servings: string
  hpp: number
  salePrice: number
  profit: number
  margin: number
  targetMargin: number | null
  recommendedPrice: number | null
}

export type RingkasanLines = {
  titleLine: string
  hppLine: string
  salePriceLine: string
  profitLine: string
  suggestionLine: string | null
  footerLine: string
  text: string
}

export function getStatusMargin(profit: number, margin: number): MarginStatus {
  if (profit < 0) return { label: 'Rugi', tone: 'risk' }
  if (margin >= 30) return { label: 'Margin sehat', tone: 'healthy' }
  if (margin >= 10) return { label: 'Margin tipis', tone: 'thin' }
  return { label: 'Untung tipis', tone: 'risk' }
}

export function createRingkasanLines(input: RingkasanInput): RingkasanLines {
  const titleLine = `${input.recipeName.trim()} (${input.servings} porsi)`
  const hppLine = `HPP: ${formatRupiah(input.hpp)}/porsi`
  const salePriceLine = `Harga jual: ${formatRupiah(input.salePrice)}`
  const profitLabel = input.profit < 0 ? 'Rugi' : 'Untung'
  const profitLine = `${profitLabel}: ${formatRupiah(Math.abs(input.profit))}/porsi (${formatMargin(input.margin)})`
  const suggestionLine =
    input.targetMargin !== null && input.recommendedPrice !== null
      ? `Saran harga margin ${formatTargetMargin(input.targetMargin)}: ${formatRupiah(input.recommendedPrice)}`
      : null
  const footerLine = '- UntungPorsi'
  const text = [
    titleLine,
    hppLine,
    salePriceLine,
    profitLine,
    suggestionLine,
    footerLine,
  ]
    .filter((line): line is string => line !== null)
    .join('\n')

  return {
    titleLine,
    hppLine,
    salePriceLine,
    profitLine,
    suggestionLine,
    footerLine,
    text,
  }
}

export function buildRingkasan(input: RingkasanInput): string {
  return createRingkasanLines(input).text
}
