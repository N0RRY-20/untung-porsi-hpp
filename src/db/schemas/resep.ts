import { sql } from 'drizzle-orm'
import {
  check,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

export const resep = pgTable(
  'resep',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    nama: text('nama').notNull(),
    jumlahPorsi: integer('jumlah_porsi').notNull(),
    hargaJual: integer('harga_jual'),
    targetMargin: numeric('target_margin', {
      precision: 5,
      scale: 2,
      mode: 'number',
    })
      .notNull()
      .default(30),
    dibuatPada: timestamp('dibuat_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
    diubahPada: timestamp('diubah_pada', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check('resep_nama_check', sql`btrim(${table.nama}) <> ''`),
    check('resep_jumlah_porsi_check', sql`${table.jumlahPorsi} > 0`),
    check(
      'resep_harga_jual_check',
      sql`${table.hargaJual} is null or ${table.hargaJual} > 0`,
    ),
    check(
      'resep_target_margin_check',
      sql`${table.targetMargin} >= 0 and ${table.targetMargin} < 100`,
    ),
    index('idx_resep_diubah_pada').on(table.diubahPada),
  ],
)
