import { useState } from 'react'
import { Link } from '@tanstack/react-router'

import { formatMargin, formatRupiah } from '#/features/kalkulator/format'
import type { ResepListItem } from '#/features/resep/types'
import { KonfirmasiHapus } from './konfirmasi-hapus'
import { MarginStatus } from './margin-status'

function formatChangedAt(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Waktu perubahan tidak tersedia'
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export function ResepCard({
  resep,
  selected,
  selectionDisabled,
  deleting,
  onSelect,
  onDelete,
}: {
  resep: ResepListItem
  selected: boolean
  selectionDisabled: boolean
  deleting: boolean
  onSelect: (id: string, checked: boolean) => void
  onDelete: (id: string) => void
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  return (
    <article className="min-w-0 rounded-3xl border border-border/80 bg-card p-4 shadow-sm sm:p-5">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-lg font-extrabold tracking-tight text-foreground">
            {resep.nama}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {resep.jumlahPorsi} porsi
          </p>
        </div>
        <label className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-2 text-xs font-semibold text-muted-foreground has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50">
          <input
            type="checkbox"
            checked={selected}
            disabled={selectionDisabled}
            onChange={(event) =>
              onSelect(resep.id, event.currentTarget.checked)
            }
            aria-label={`Pilih ${resep.nama} untuk dibandingkan`}
            className="size-4 accent-[var(--palm)]"
          />
          Bandingkan
        </label>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-muted/35 p-3 sm:grid-cols-4">
        <Metric
          label="HPP / porsi"
          value={resep.hpp === null ? '—' : formatRupiah(resep.hpp)}
        />
        <Metric
          label="Harga jual"
          value={resep.hargaJual === null ? '—' : formatRupiah(resep.hargaJual)}
        />
        <Metric
          label="Untung / porsi"
          value={resep.profit === null ? '—' : formatRupiah(resep.profit)}
        />
        <Metric
          label="Margin"
          value={resep.margin === null ? '—' : formatMargin(resep.margin)}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <MarginStatus profit={resep.profit} margin={resep.margin} />
        <p className="text-xs text-muted-foreground">
          Diubah {formatChangedAt(resep.diubahPada)}
        </p>
      </div>

      <div className="mt-4 flex flex-col gap-2 border-t border-border/70 pt-4 sm:flex-row">
        <Link
          to="/kalkulator"
          search={{ resep: resep.id }}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground no-underline hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Buka
        </Link>
        <button
          type="button"
          onClick={() => setConfirmingDelete(true)}
          disabled={deleting}
          className="min-h-11 rounded-xl border border-border px-4 text-sm font-bold text-foreground hover:bg-accent disabled:opacity-60 sm:min-w-28"
        >
          Hapus
        </button>
      </div>

      {confirmingDelete && (
        <KonfirmasiHapus
          nama={resep.nama}
          deleting={deleting}
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() => onDelete(resep.id)}
        />
      )}
    </article>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-sm font-extrabold text-foreground">
        {value}
      </p>
    </div>
  )
}
