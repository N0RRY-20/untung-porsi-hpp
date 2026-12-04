import { sql } from 'drizzle-orm'
import { check, index, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { resep } from './resep'

export const biayaLainResep = pgTable(
  'biaya_lain_resep',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    resepId: uuid('resep_id')
      .notNull()
      .references(() => resep.id, { onDelete: 'cascade' }),
    nama: text('nama').notNull(),
    nominalPerPorsi: integer('nominal_per_porsi').notNull(),
    urutan: integer('urutan').notNull().default(0),
  },
  (table) => [
    check('biaya_lain_resep_nama_check', sql`btrim(${table.nama}) <> ''`),
    check('biaya_lain_resep_nominal_check', sql`${table.nominalPerPorsi} >= 0`),
    index('idx_biaya_lain_resep_resep_urutan').on(table.resepId, table.urutan),
  ],
)
