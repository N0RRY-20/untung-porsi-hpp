export const MAX_RECEIPT_IMAGE_BYTES = 1_500_000
const MAX_IMAGE_DIMENSION = 1600
const QUALITY_STEPS = [0.82, 0.7, 0.55, 0.45, 0.35]

export type CompressedReceiptImage = {
  base64: string
  mimeType: 'image/jpeg'
  byteSize: number
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(
        new Error('Foto tidak dapat dibuka. Pastikan file gambar tidak rusak.'),
      )
    }
    image.src = url
  })
}

function canvasToJpegBlob(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Gagal memproses foto struk di browser.'))
          return
        }
        resolve(blob)
      },
      'image/jpeg',
      quality,
    )
  })
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : ''
      const commaIndex = result.indexOf(',')
      if (commaIndex === -1) {
        reject(new Error('Gagal membaca hasil kompresi foto.'))
        return
      }
      resolve(result.slice(commaIndex + 1))
    }
    reader.onerror = () => {
      reject(new Error('Gagal membaca foto untuk dikirim ke AI.'))
    }
    reader.readAsDataURL(blob)
  })
}

export async function compressReceiptImage(
  file: File,
): Promise<CompressedReceiptImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih file gambar (JPG, PNG, atau WebP).')
  }

  if (typeof document === 'undefined') {
    throw new Error('Pemrosesan foto hanya tersedia di browser.')
  }

  const image = await loadImageElement(file)
  const sourceWidth = image.naturalWidth || image.width
  const sourceHeight = image.naturalHeight || image.height

  if (sourceWidth <= 0 || sourceHeight <= 0) {
    throw new Error('Ukuran foto tidak valid.')
  }

  const scale = Math.min(
    1,
    MAX_IMAGE_DIMENSION / Math.max(sourceWidth, sourceHeight),
  )
  const targetWidth = Math.max(1, Math.round(sourceWidth * scale))
  const targetHeight = Math.max(1, Math.round(sourceHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight

  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Browser tidak mendukung pemrosesan gambar.')
  }

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, targetWidth, targetHeight)
  context.drawImage(image, 0, 0, targetWidth, targetHeight)

  let selectedBlob: Blob | null = null
  for (const quality of QUALITY_STEPS) {
    const blob = await canvasToJpegBlob(canvas, quality)
    selectedBlob = blob
    if (blob.size <= MAX_RECEIPT_IMAGE_BYTES) {
      break
    }
  }

  if (!selectedBlob) {
    throw new Error('Gagal mengompres foto struk.')
  }

  if (selectedBlob.size > MAX_RECEIPT_IMAGE_BYTES) {
    throw new Error(
      'Ukuran foto masih terlalu besar setelah dikompres. Coba crop atau foto ulang lebih dekat.',
    )
  }

  const base64 = await blobToBase64(selectedBlob)
  return {
    base64,
    mimeType: 'image/jpeg',
    byteSize: selectedBlob.size,
  }
}
