import { clientTools } from '@tanstack/ai-react'
import {
  bandingkanResepDef,
  cariResepDef,
  daftarResepDef,
  detailResepDef,
  hitungKalkulatorDef,
  muatResepKeFormDef,
  ringkasanShareDef,
  simpanResepDef,
  ubahResepDef,
} from './definitions'
import { createAsistenToolExecutors } from './executors'

export function createAsistenClientTools(
  options: {
    onOpenInCalculator?: (id: string) => void
  } = {},
) {
  const executors = createAsistenToolExecutors(undefined, options)

  return clientTools(
    daftarResepDef.client(() => executors.daftar_resep()),
    detailResepDef.client((input) => executors.detail_resep(input)),
    hitungKalkulatorDef.client((input) => executors.hitung_kalkulator(input)),
    bandingkanResepDef.client((input) => executors.bandingkan_resep(input)),
    ringkasanShareDef.client((input) => executors.ringkasan_share(input)),
    cariResepDef.client((input) => executors.cari_resep(input)),
    simpanResepDef.client((input) => executors.simpan_resep(input)),
    ubahResepDef.client((input) => executors.ubah_resep(input)),
    muatResepKeFormDef.client((input) => executors.muat_resep_ke_form(input)),
  )
}
