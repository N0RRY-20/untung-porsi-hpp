import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowDown, Sparkles } from 'lucide-react'
import { ContohResepCard } from '#/components/contoh-resep-card'
import { contohResep } from '#/features/contoh/data'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  return (
    <main className="landing-page">
      <header className="site-header page-wrap">
        <a className="brand-mark" href="/" aria-label="UntungPorsi, beranda">
          <span className="brand-icon" aria-hidden="true">
            <Sparkles size={17} />
          </span>
          <span>
            Untung<span className="brand-accent">Porsi</span>
          </span>
        </a>
        <span className="header-note">Teman hitung usaha rumahan</span>
      </header>

      <section className="hero page-wrap" aria-labelledby="hero-title">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="eyebrow-dot" /> HITUNGAN YANG LEBIH JELAS
          </span>
          <h1 id="hero-title" className="display-title">
            Tahu untung per porsi sebelum jualan.
          </h1>
          <p className="hero-subcopy">Contoh resep siap pakai. Tanpa login.</p>
          <div className="hero-actions">
            <Link to="/kalkulator" className="hero-action hero-action-primary">
              Mulai hitung
            </Link>
            <Link to="/resep" className="hero-action hero-action-secondary">
              Resep tersimpan
            </Link>
            <Link to="/asisten" className="hero-action hero-action-secondary">
              Asisten AI
            </Link>
            <Link
              to="/pengaturan-ai"
              className="hero-action hero-action-secondary"
            >
              Pengaturan AI
            </Link>
          </div>
        </div>
        <div className="hero-stamp" aria-hidden="true">
          <span className="stamp-spark">✳</span>
          <span>
            Mulai dari
            <br />
            contoh
          </span>
          <ArrowDown size={17} />
        </div>
      </section>

      <section
        className="examples-section page-wrap"
        aria-labelledby="examples-title"
      >
        <div className="section-heading">
          <div>
            <p className="section-kicker">ANGKA NYATA, LANGSUNG TERLIHAT</p>
            <h2 id="examples-title">Contoh resep</h2>
          </div>
          <p className="section-note">
            Semua biaya sudah dihitung
            <br className="desktop-break" /> per porsi.
          </p>
        </div>
        <div className="recipe-grid">
          {contohResep.map((resep, index) => (
            <ContohResepCard key={resep.nama} resep={resep} index={index} />
          ))}
        </div>
        <p className="page-footnote">
          HPP adalah total biaya bahan dan biaya lain untuk satu porsi.
        </p>
      </section>
    </main>
  )
}
