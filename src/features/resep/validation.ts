import type { Unit } from '#/features/kalkulator/types'
import type { ResepPayload, SaveResepResult } from './types'

const unitFamilies: Record<Unit, string> = {
  g: 'massa',
  kg: 'massa',
  ml: 'volume',
  l: 'volume',
  pcs: 'hitung',
}

const integerMin = -2_147_483_648
const integerMax = 2_147_483_647
const numericMax = 999_999_999.999

export type ResepValidationResult =
  { ok: true; payload: ResepPayload } | Extract<SaveResepResult, { ok: false }>

function fail(
  message: string,
  fieldErrors?: Record<string, string>,
): ResepValidationResult {
  return { ok: false, message, ...(fieldErrors ? { fieldErrors } : {}) }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isUnit(value: unknown): value is Unit {
  return (
    value === 'g' ||
    value === 'kg' ||
    value === 'ml' ||
    value === 'l' ||
    value === 'pcs'
  )
}

function isSafeIntegerColumn(value: number): boolean {
  return (
    Number.isSafeInteger(value) && value >= integerMin && value <= integerMax
  )
}

export function validateResepPayload(input: unknown): ResepValidationResult {
  if (!isRecord(input)) return fail('Data resep tidak valid.')

  const nama = typeof input.nama === 'string' ? input.nama.trim() : ''
  if (!nama)
    return fail('Nama resep wajib diisi.', { nama: 'Nama resep wajib diisi.' })

  const jumlahPorsi = input.jumlahPorsi
  if (
    typeof jumlahPorsi !== 'number' ||
    !Number.isInteger(jumlahPorsi) ||
    jumlahPorsi <= 0 ||
    jumlahPorsi > integerMax
  ) {
    return fail('Jumlah porsi harus berupa bilangan bulat lebih dari 0.', {
      jumlahPorsi: 'Jumlah porsi harus berupa bilangan bulat lebih dari 0.',
    })
  }

  let hargaJual: number | null = null
  if (input.hargaJual !== null) {
    if (
      typeof input.hargaJual !== 'number' ||
      !Number.isFinite(input.hargaJual) ||
      input.hargaJual <= 0
    ) {
      return fail('Harga jual harus kosong atau lebih dari 0.', {
        hargaJual: 'Harga jual harus kosong atau lebih dari 0.',
      })
    }
    hargaJual = Math.round(input.hargaJual)
    if (!isSafeIntegerColumn(hargaJual) || hargaJual <= 0) {
      return fail('Harga jual melebihi batas yang bisa disimpan.', {
        hargaJual: 'Harga jual melebihi batas yang bisa disimpan.',
      })
    }
  }

  if (
    typeof input.targetMargin !== 'number' ||
    !Number.isFinite(input.targetMargin) ||
    input.targetMargin < 0 ||
    input.targetMargin >= 100
  ) {
    return fail('Target margin harus 0% sampai di bawah 100%.', {
      targetMargin: 'Target margin harus 0% sampai di bawah 100%.',
    })
  }
  const targetMargin = Math.round(input.targetMargin * 100) / 100
  if (targetMargin >= 100) {
    return fail('Target margin setelah pembulatan harus di bawah 100%.', {
      targetMargin: 'Target margin setelah pembulatan harus di bawah 100%.',
    })
  }

  if (!Array.isArray(input.bahan) || input.bahan.length === 0) {
    return fail('Tambahkan minimal satu bahan resep.', {
      bahan: 'Tambahkan minimal satu bahan resep.',
    })
  }

  const bahan: ResepPayload['bahan'] = []
  for (let index = 0; index < input.bahan.length; index += 1) {
    const row = input.bahan[index]
    const field = `bahan.${index}`
    if (!isRecord(row)) return fail(`Bahan ${index + 1} tidak valid.`)

    const namaBahan = typeof row.nama === 'string' ? row.nama.trim() : ''
    if (!namaBahan) {
      return fail(`Nama bahan ${index + 1} wajib diisi.`, {
        [`${field}.nama`]: 'Nama bahan wajib diisi.',
      })
    }

    const dipakai = row.dipakai
    if (
      typeof dipakai !== 'number' ||
      !Number.isFinite(dipakai) ||
      dipakai <= 0 ||
      dipakai > numericMax
    ) {
      return fail(`Jumlah dipakai untuk ${namaBahan} harus lebih dari 0.`, {
        [`${field}.dipakai`]: 'Jumlah dipakai harus lebih dari 0.',
      })
    }
    const jumlahBeli = row.jumlahBeli
    if (
      typeof jumlahBeli !== 'number' ||
      !Number.isFinite(jumlahBeli) ||
      jumlahBeli <= 0 ||
      jumlahBeli > numericMax
    ) {
      return fail(`Jumlah beli untuk ${namaBahan} harus lebih dari 0.`, {
        [`${field}.jumlahBeli`]: 'Jumlah beli harus lebih dari 0.',
      })
    }
    const dipakaiRounded = Math.round(dipakai * 1000) / 1000
    const jumlahBeliRounded = Math.round(jumlahBeli * 1000) / 1000
    if (dipakaiRounded <= 0) {
      return fail(`Jumlah dipakai untuk ${namaBahan} terlalu kecil.`, {
        [`${field}.dipakai`]: 'Jumlah dipakai minimal 0,001.',
      })
    }
    if (jumlahBeliRounded <= 0) {
      return fail(`Jumlah beli untuk ${namaBahan} terlalu kecil.`, {
        [`${field}.jumlahBeli`]: 'Jumlah beli minimal 0,001.',
      })
    }

    const hargaBeli = row.hargaBeli
    if (
      typeof hargaBeli !== 'number' ||
      !Number.isFinite(hargaBeli) ||
      hargaBeli < 0
    ) {
      return fail(`Harga beli untuk ${namaBahan} tidak boleh kurang dari 0.`, {
        [`${field}.hargaBeli`]: 'Harga beli harus 0 atau lebih.',
      })
    }
    const hargaBeliRounded = Math.round(hargaBeli)
    if (!isSafeIntegerColumn(hargaBeliRounded)) {
      return fail(
        `Harga beli untuk ${namaBahan} melebihi batas yang bisa disimpan.`,
        {
          [`${field}.hargaBeli`]:
            'Harga beli melebihi batas yang bisa disimpan.',
        },
      )
    }

    if (!isUnit(row.satuanDipakai) || !isUnit(row.satuanBeli)) {
      return fail(`Satuan untuk ${namaBahan} harus g, kg, ml, l, atau pcs.`, {
        [`${field}.satuan`]: 'Pilih satuan g, kg, ml, l, atau pcs.',
      })
    }
    if (unitFamilies[row.satuanDipakai] !== unitFamilies[row.satuanBeli]) {
      return fail(
        `Satuan dipakai dan beli untuk ${namaBahan} harus satu keluarga.`,
        {
          [`${field}.satuan`]: 'Satuan dipakai dan beli harus satu keluarga.',
        },
      )
    }

    bahan.push({
      nama: namaBahan,
      dipakai: dipakaiRounded,
      satuanDipakai: row.satuanDipakai,
      hargaBeli: hargaBeliRounded,
      jumlahBeli: jumlahBeliRounded,
      satuanBeli: row.satuanBeli,
    })
  }

  if (!Array.isArray(input.biayaLain)) {
    return fail('Daftar biaya lain tidak valid.', {
      biayaLain: 'Daftar biaya lain tidak valid.',
    })
  }
  const biayaLain: ResepPayload['biayaLain'] = []
  for (let index = 0; index < input.biayaLain.length; index += 1) {
    const row = input.biayaLain[index]
    if (!isRecord(row)) return fail(`Biaya lain ${index + 1} tidak valid.`)
    const namaBiaya = typeof row.nama === 'string' ? row.nama.trim() : ''
    if (!namaBiaya) {
      return fail(`Nama biaya lain ${index + 1} wajib diisi.`, {
        [`biayaLain.${index}.nama`]: 'Nama biaya wajib diisi.',
      })
    }
    if (
      typeof row.nominalPerPorsi !== 'number' ||
      !Number.isFinite(row.nominalPerPorsi) ||
      row.nominalPerPorsi < 0
    ) {
      return fail(`Nominal ${namaBiaya} harus 0 atau lebih.`, {
        [`biayaLain.${index}.nominalPerPorsi`]: 'Nominal harus 0 atau lebih.',
      })
    }
    const nominalPerPorsi = Math.round(row.nominalPerPorsi)
    if (!isSafeIntegerColumn(nominalPerPorsi)) {
      return fail(`Nominal ${namaBiaya} melebihi batas yang bisa disimpan.`, {
        [`biayaLain.${index}.nominalPerPorsi`]:
          'Nominal melebihi batas yang bisa disimpan.',
      })
    }
    biayaLain.push({ nama: namaBiaya, nominalPerPorsi })
  }

  return {
    ok: true,
    payload: { nama, jumlahPorsi, hargaJual, targetMargin, bahan, biayaLain },
  }
}
