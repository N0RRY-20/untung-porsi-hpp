import { sql } from 'drizzle-orm'
import { check, numeric, pgTable, text } from 'drizzle-orm/pg-core'

export const satuan = pgTable(
  'satuan',
  {
    kode: text('kode').primaryKey(),
    keluarga: text('keluarga').notNull(),
    faktorKeDasar: numeric('faktor_ke_dasar', {
      precision: 12,
      scale: 6,
      mode: 'number',
    }).notNull(),
  },
  (table) => [
    check(
      'satuan_keluarga_check',
      sql`${table.keluarga} in ('massa', 'volume', 'hitung')`,
    ),
    check('satuan_faktor_ke_dasar_check', sql`${table.faktorKeDasar} > 0`),
  ],
)
