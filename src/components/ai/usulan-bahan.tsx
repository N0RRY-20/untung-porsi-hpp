import { AlertTriangle, Check, Layers, Plus, Trash2 } from 'lucide-react'
import {
  VALID_UNITS,
  areUnitFamiliesCompatible,
  computeDuplicateGroups,
} from '#/features/ai/parse'
import type {
  DuplicateBahanGroup,
  UsulanBahanItem,
  UsulanBiayaLainItem,
} from '#/features/ai/types'
import { formatRupiah } from '#/features/kalkulator/format'
import type { Unit } from '#/features/kalkulator/types'

export type UsulanBahanMode = 'scan-struk' | 'sulap-resep'

export function UsulanBahan({
  mode,
  items,
  onItemsChange,
  otherCosts = [],
  onOtherCostsChange,
  rejectedNotes = [],
  missingCoreCosts = [],
  catatan,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  mode: UsulanBahanMode
  items: UsulanBahanItem[]
  onItemsChange: (next: UsulanBahanItem[]) => void
  otherCosts?: UsulanBiayaLainItem[]
  onOtherCostsChange?: (next: UsulanBiayaLainItem[]) => void
  rejectedNotes?: string[]
  missingCoreCosts?: string[]
  catatan?: string | null
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  const duplicateGroups =
    mode === 'scan-struk' ? computeDuplicateGroups(items) : []

  const selectedItems = items.filter((item) => item.selected)
  const selectedCosts = otherCosts.filter((cost) => cost.selected)

  const hasUnitMismatch = selectedItems.some(
    (item) => !areUnitFamiliesCompatible(item.satuanDipakai, item.satuanBeli),
  )
  const hasEmptySelectedName = selectedItems.some(
    (item) => item.nama.trim() === '',
  )
  const hasEmptyCostName = selectedCosts.some((cost) => cost.nama.trim() === '')

  const canConfirm =
    selectedItems.length > 0 &&
    !hasUnitMismatch &&
    !hasEmptySelectedName &&
    !hasEmptyCostName

  function updateItem<TField extends keyof UsulanBahanItem>(
    id: string,
    field: TField,
    value: UsulanBahanItem[TField],
  ) {
    onItemsChange(
      items.map((item) => {
        if (item.id !== id) return item
        if (
          field === 'satuanBeli' &&
          item.dipakai.trim() === '' &&
          typeof value === 'string'
        ) {
          return {
            ...item,
            satuanBeli: value as Unit,
            satuanDipakai: value as Unit,
          }
        }
        return { ...item, [field]: value }
      }),
    )
  }

  function toggleAllItems(selected: boolean) {
    onItemsChange(items.map((item) => ({ ...item, selected })))
  }

  function mergeDuplicateGroup(group: DuplicateBahanGroup) {
    const groupSet = new Set(group.itemIds)
    const firstIndex = items.findIndex((item) => groupSet.has(item.id))
    if (firstIndex === -1) return

    const first = items[firstIndex]
    const mergedItem: UsulanBahanItem = {
      ...first,
      selected: true,
      hargaBeli:
        group.totalHarga > 0 ? String(group.totalHarga) : first.hargaBeli,
      jumlahBeli:
        group.totalJumlah !== null
          ? String(Math.round(group.totalJumlah * 1000) / 1000)
          : first.jumlahBeli,
      satuanBeli: group.satuan ?? first.satuanBeli,
      warning:
        group.totalJumlah === null
          ? 'Hasil penggabungan item duplikat — cek ulang jumlah beli.'
          : undefined,
    }

    const next: UsulanBahanItem[] = []
    let inserted = false
    for (const item of items) {
      if (groupSet.has(item.id)) {
        if (!inserted) {
          next.push(mergedItem)
          inserted = true
        }
        continue
      }
      next.push(item)
    }
    onItemsChange(next)
  }

  function updateOtherCost<TField extends keyof UsulanBiayaLainItem>(
    id: string,
    field: TField,
    value: UsulanBiayaLainItem[TField],
  ) {
    if (!onOtherCostsChange) return
    onOtherCostsChange(
      otherCosts.map((cost) =>
        cost.id === id ? { ...cost, [field]: value } : cost,
      ),
    )
  }

  function addOtherCostRow() {
    if (!onOtherCostsChange) return
    onOtherCostsChange([
      ...otherCosts,
      {
        id: `sulap-biaya-manual-${Date.now()}`,
        selected: true,
        nama: '',
        nominalPerPorsi: '',
      },
    ])
  }

  const disclaimerText =
    mode === 'scan-struk'
      ? 'Cek ulang harga sebelum dipakai — AI bisa salah baca.'
      : 'Estimasi — ganti dengan harga belanja kamu yang sebenarnya.'

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[var(--chip-line)] bg-[var(--foam)] p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
        <div>
          <p className="text-sm font-extrabold text-foreground">
            Selesai — periksa dulu ya
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {selectedItems.length} dari {items.length} bahan dicentang. Semua
            angka bisa diedit langsung sebelum masuk.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleAllItems(true)}
            className="min-h-9 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-foreground hover:bg-accent"
          >
            Pilih semua
          </button>
          <button
            type="button"
            onClick={() => toggleAllItems(false)}
            className="min-h-9 rounded-lg border border-border bg-card px-2.5 text-xs font-semibold text-muted-foreground hover:bg-accent"
          >
            Kosongkan
          </button>
        </div>
      </div>

      <div
        className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-semibold text-amber-950"
        role="note"
      >
        <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>{disclaimerText}</span>
      </div>

      {(catatan || rejectedNotes.length > 0) && (
        <div className="rounded-xl border border-border bg-card px-3 py-2.5 text-xs leading-5 text-muted-foreground">
          {catatan && (
            <p className="font-semibold text-foreground">Catatan: {catatan}</p>
          )}
          {rejectedNotes.length > 0 && (
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-amber-900">
              {rejectedNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {duplicateGroups.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-amber-300/80 bg-amber-50/70 p-3">
          <p className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
            <Layers aria-hidden="true" className="size-4 shrink-0" />
            <span>Ada item yang namanya mirip atau sama:</span>
          </p>
          {duplicateGroups.map((group) => (
            <div
              key={group.normalizedName}
              className="flex flex-col gap-2 rounded-lg bg-card p-2.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="text-xs text-foreground">
                <strong>{group.displayName}</strong> ({group.itemIds.length}{' '}
                baris, total{' '}
                {group.totalHarga > 0 ? formatRupiah(group.totalHarga) : 'Rp0'})
              </p>
              <button
                type="button"
                onClick={() => mergeDuplicateGroup(group)}
                className="min-h-9 shrink-0 rounded-lg border border-[var(--chip-line)] bg-[var(--sand)] px-3 text-xs font-bold text-[var(--sea-ink)] hover:opacity-90"
              >
                Gabungkan item duplikat
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3">
        {items.map((item) => {
          const unitCompatible = areUnitFamiliesCompatible(
            item.satuanDipakai,
            item.satuanBeli,
          )
          const showYellowWarning = Boolean(item.warning) || !unitCompatible

          return (
            <article
              key={item.id}
              className={`rounded-2xl border p-3 transition ${
                !item.selected
                  ? 'border-border/60 bg-muted/25 opacity-65'
                  : !unitCompatible
                    ? 'border-destructive bg-rose-50/40'
                    : showYellowWarning
                      ? 'border-amber-300 bg-amber-50/35'
                      : 'border-border bg-card'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-xs font-bold text-foreground">
                  <input
                    type="checkbox"
                    checked={item.selected}
                    onChange={(event) =>
                      updateItem(
                        item.id,
                        'selected',
                        event.currentTarget.checked,
                      )
                    }
                    className="size-4 accent-[var(--palm)]"
                  />
                  <span>Masukkan bahan ini</span>
                </label>
                {item.isEstimate && (
                  <span className="rounded-full bg-[var(--sand)] px-2 py-0.5 text-[10px] font-bold text-[var(--lagoon-deep)]">
                    Estimasi
                  </span>
                )}
              </div>

              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                    Nama bahan
                  </span>
                  <input
                    type="text"
                    value={item.nama}
                    onChange={(event) =>
                      updateItem(item.id, 'nama', event.currentTarget.value)
                    }
                    placeholder="Nama bahan"
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                    Harga beli (Rp)
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    value={item.hargaBeli}
                    onChange={(event) =>
                      updateItem(
                        item.id,
                        'hargaBeli',
                        event.currentTarget.value,
                      )
                    }
                    placeholder="Contoh: 165000"
                    className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                    Jumlah & satuan beli
                  </span>
                  <div className="grid h-10 grid-cols-[minmax(0,1fr)_72px] overflow-hidden rounded-xl border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={item.jumlahBeli}
                      onChange={(event) =>
                        updateItem(
                          item.id,
                          'jumlahBeli',
                          event.currentTarget.value,
                        )
                      }
                      placeholder="1"
                      className="h-full w-full min-w-0 bg-transparent px-3 text-sm text-foreground outline-none"
                    />
                    <select
                      aria-label={`Satuan beli ${item.nama}`}
                      value={item.satuanBeli}
                      onChange={(event) =>
                        updateItem(
                          item.id,
                          'satuanBeli',
                          event.currentTarget.value as Unit,
                        )
                      }
                      className="h-full border-l border-input bg-muted/45 px-1.5 text-xs font-bold text-foreground outline-none"
                    >
                      {VALID_UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>

                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-[11px] font-semibold text-muted-foreground">
                    Jumlah dipakai di resep{' '}
                    {mode === 'scan-struk' ? '(opsional sekarang)' : ''}
                  </span>
                  <div className="grid h-10 grid-cols-[minmax(0,1fr)_72px] overflow-hidden rounded-xl border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={item.dipakai}
                      onChange={(event) =>
                        updateItem(
                          item.id,
                          'dipakai',
                          event.currentTarget.value,
                        )
                      }
                      placeholder={
                        mode === 'scan-struk'
                          ? 'Boleh diisi nanti di kalkulator'
                          : 'Contoh: 500'
                      }
                      className="h-full w-full min-w-0 bg-transparent px-3 text-sm text-foreground outline-none"
                    />
                    <select
                      aria-label={`Satuan dipakai ${item.nama}`}
                      value={item.satuanDipakai}
                      onChange={(event) =>
                        updateItem(
                          item.id,
                          'satuanDipakai',
                          event.currentTarget.value as Unit,
                        )
                      }
                      className="h-full border-l border-input bg-muted/45 px-1.5 text-xs font-bold text-foreground outline-none"
                    >
                      {VALID_UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>
              </div>

              {!unitCompatible && (
                <p
                  className="mt-2 text-xs font-semibold text-destructive"
                  role="alert"
                >
                  Satuan dipakai ({item.satuanDipakai}) dan satuan beli (
                  {item.satuanBeli}) harus satu keluarga (g/kg, ml/l, atau pcs).
                </p>
              )}

              {unitCompatible && item.warning && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-900">
                  <AlertTriangle
                    aria-hidden="true"
                    className="size-3.5 shrink-0"
                  />
                  <span>{item.warning}</span>
                </p>
              )}
            </article>
          )
        })}
      </div>

      {mode === 'sulap-resep' && onOtherCostsChange && (
        <div className="border-t border-border/70 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-foreground">
                Usulan biaya lain per porsi
              </h3>
              <p className="text-xs text-muted-foreground">
                Tenaga kerja, gas/listrik, dan kemasan jangan sampai terlewat.
              </p>
            </div>
            <button
              type="button"
              onClick={addOtherCostRow}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-xs font-bold text-foreground hover:bg-accent"
            >
              <Plus aria-hidden="true" className="size-3.5" />
              <span>Tambah biaya</span>
            </button>
          </div>

          {missingCoreCosts.length > 0 && (
            <p className="mt-2 rounded-xl border border-amber-300/80 bg-amber-50 px-3 py-2 text-xs text-amber-950">
              Cek lagi: biaya {missingCoreCosts.join(', ')} belum masuk di
              daftar.
            </p>
          )}

          <div className="mt-2.5 flex flex-col gap-2">
            {otherCosts.map((cost) => (
              <div
                key={cost.id}
                className="flex flex-col gap-2 rounded-xl border border-border bg-card p-2.5 sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 items-center gap-2">
                  <input
                    type="checkbox"
                    aria-label={`Pilih biaya ${cost.nama || 'lain'}`}
                    checked={cost.selected}
                    onChange={(event) =>
                      updateOtherCost(
                        cost.id,
                        'selected',
                        event.currentTarget.checked,
                      )
                    }
                    className="size-4 shrink-0 accent-[var(--palm)]"
                  />
                  <input
                    type="text"
                    value={cost.nama}
                    onChange={(event) =>
                      updateOtherCost(
                        cost.id,
                        'nama',
                        event.currentTarget.value,
                      )
                    }
                    placeholder="Nama biaya (mis. Tenaga kerja)"
                    className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-full items-center rounded-lg border border-input bg-background sm:w-40">
                    <span className="pl-2.5 text-xs font-semibold text-muted-foreground">
                      Rp
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      value={cost.nominalPerPorsi}
                      onChange={(event) =>
                        updateOtherCost(
                          cost.id,
                          'nominalPerPorsi',
                          event.currentTarget.value,
                        )
                      }
                      placeholder="0"
                      className="h-full w-full min-w-0 bg-transparent px-2 text-sm text-foreground outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    aria-label={`Hapus usulan biaya ${cost.nama}`}
                    onClick={() =>
                      onOtherCostsChange(
                        otherCosts.filter((item) => item.id !== cost.id),
                      )
                    }
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2 border-t border-border/70 pt-3 sm:flex-row">
        <button
          type="button"
          onClick={onConfirm}
          disabled={!canConfirm}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-xs transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Check aria-hidden="true" className="size-4" />
          <span>{confirmLabel}</span>
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-bold text-foreground hover:bg-accent"
        >
          Batal
        </button>
      </div>
    </div>
  )
}
