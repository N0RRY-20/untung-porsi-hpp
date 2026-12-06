export class AiClientError extends Error {
  readonly code: string
  readonly status: number

  constructor(code: string, status: number, message: string) {
    super(message)
    this.name = 'AiClientError'
    this.code = code
    this.status = status
  }
}

export function translateAiError(
  code?: string | null,
  status = 500,
  fallbackMessage?: string | null,
): string {
  const normalizedCode = (code ?? '').toUpperCase()
  const fallbackLower = (fallbackMessage ?? '').toLowerCase()

  if (normalizedCode === 'RATE_LIMITED_LOCAL') {
    return (
      fallbackMessage ||
      'Batas aman penggunaan AI tercapai. Coba lagi beberapa menit lagi.'
    )
  }

  if (
    status === 401 ||
    status === 403 ||
    normalizedCode === 'BYOK_MISSING' ||
    normalizedCode === 'INVALID_API_KEY' ||
    fallbackLower.includes('api key') ||
    fallbackLower.includes('unauthorized') ||
    fallbackLower.includes('permission denied')
  ) {
    return 'Kunci API Gemini ditolak atau belum aktif. Periksa lagi di halaman Pengaturan AI.'
  }

  if (
    status === 429 ||
    normalizedCode === 'QUOTA_EXCEEDED' ||
    fallbackLower.includes('quota') ||
    fallbackLower.includes('rate limit') ||
    fallbackLower.includes('resource_exhausted')
  ) {
    return 'Kuota kunci Gemini sedang habis atau terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.'
  }

  if (status === 413 || normalizedCode === 'PAYLOAD_TOO_LARGE') {
    return 'Ukuran foto atau data terlalu besar. Coba ambil ulang foto yang lebih kecil.'
  }

  if (
    status === 408 ||
    status === 504 ||
    normalizedCode === 'TIMEOUT' ||
    fallbackLower.includes('timeout') ||
    fallbackLower.includes('aborted')
  ) {
    return 'AI terlalu lama merespons. Coba lagi sebentar atau isi data secara manual.'
  }

  if (
    status === 404 ||
    normalizedCode === 'MODEL_NOT_FOUND' ||
    fallbackLower.includes('not found')
  ) {
    return 'Model Gemini yang dipilih tidak tersedia untuk kunci ini. Coba ganti model di Pengaturan AI.'
  }

  if (normalizedCode === 'NETWORK_ERROR') {
    return 'Jaringan bermasalah atau tidak tersambung ke server. Periksa internet lalu coba lagi.'
  }

  if (fallbackMessage && fallbackMessage.trim().length > 0) {
    return fallbackMessage
  }

  return 'Terjadi kendala saat menghubungi AI. Coba lagi atau lanjutkan secara manual.'
}
