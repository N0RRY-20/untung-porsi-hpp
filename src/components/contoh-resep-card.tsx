import { ArrowDownRight, ArrowUpRight, Croissant, CupSoda } from 'lucide-react'
import { hitungHpp } from '#/lib/hpp'
import { formatPersen, formatRupiah } from '#/lib/format'
import type { ContohResepCardProps } from '#/types/contoh-resep-card'

export function ContohResepCard({ resep, index }: ContohResepCardProps) {
  const hasil = hitungHpp(
    resep.bahan,
    resep.biayaLain,
    resep.jumlahPorsi,
    resep.hargaJual,
  )
  const status =
    hasil.marginPersen >= 30
      ? { label: 'Margin sehat', style: 'status-healthy' }
      : hasil.marginPersen >= 10
        ? { label: 'Margin perlu dijaga', style: 'status-watch' }
        : { label: 'Untung tipis', style: 'status-low' }
  const Icon = index === 0 ? Croissant : CupSoda
  const ArahUntung = hasil.untungPerPorsi >= 0 ? ArrowUpRight : ArrowDownRight

  return (
    <article className="recipe-card">
      <div className="recipe-card-top">
        <div className="recipe-icon" aria-hidden="true">
          <Icon size={23} strokeWidth={1.8} />
        </div>
        <span className={`status-badge ${status.style}`}>
          <span className="status-dot" aria-hidden="true" />
          {status.label}
        </span>
      </div>

      <h3 className="recipe-name">{resep.nama}</h3>
      <p className="recipe-yield">Contoh resep · {resep.jumlahPorsi} porsi</p>

      <div className="recipe-metrics">
        <div className="metric metric-cost">
          <span className="metric-label">
            Modal per porsi <span>(HPP)</span>
          </span>
          <strong>{formatRupiah(hasil.hppPerPorsi)}</strong>
        </div>
        <div className="metric metric-price">
          <span className="metric-label">Harga jual</span>
          <strong>{formatRupiah(resep.hargaJual)}</strong>
        </div>
        <div className="metric metric-profit">
          <span className="metric-label">Untung per porsi</span>
          <strong>
            <ArahUntung size={17} aria-hidden="true" />
            {formatRupiah(hasil.untungPerPorsi)}
          </strong>
        </div>
        <div className="metric metric-margin">
          <span className="metric-label">Margin</span>
          <strong>{formatPersen(hasil.marginPersen)}</strong>
        </div>
      </div>

      <p className="recipe-summary">{resep.ringkasan}</p>
    </article>
  )
}
