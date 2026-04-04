import pool from '../config/database.js'

const parsePct = (raw, fallback) => {
  const value = Number(raw)
  if (!Number.isFinite(value)) return fallback
  if (value > 1) return value / 100
  return value
}

const minPct = parsePct(process.env.MIN_COST_PCT, 0.6)
const maxPct = parsePct(process.env.MAX_COST_PCT, 0.8)

if (minPct <= 0 || maxPct <= 0 || minPct >= maxPct || maxPct >= 1) {
  console.error('Invalid percentage range. Ensure 0 < MIN_COST_PCT < MAX_COST_PCT < 1 (or use 60/80 style values).')
  process.exit(1)
}

const updateAll = String(process.env.UPDATE_ALL ?? 'true').toLowerCase() === 'true'

const formatPct = (value) => `${(value * 100).toFixed(2)}%`

async function bootstrapPurchaseCosts() {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const whereClause = updateAll
      ? 'base_price > 0'
      : 'base_price > 0 AND COALESCE(purchase_cost, 0) <= 0'

    const updatedResult = await client.query(
      `UPDATE products
       SET purchase_cost = ROUND((base_price * (($1::numeric) + random() * (($2::numeric) - ($1::numeric))))::numeric, 2),
           updated_at = CURRENT_TIMESTAMP
       WHERE ${whereClause}
       RETURNING product_id, name, base_price, purchase_cost`,
      [minPct, maxPct]
    )

    const rows = updatedResult.rows

    const summary = rows.reduce(
      (acc, row) => {
        const base = Number(row.base_price || 0)
        const cost = Number(row.purchase_cost || 0)
        const marginPct = base > 0 ? ((base - cost) / base) * 100 : 0
        acc.totalBase += base
        acc.totalCost += cost
        acc.minMargin = Math.min(acc.minMargin, marginPct)
        acc.maxMargin = Math.max(acc.maxMargin, marginPct)
        return acc
      },
      { totalBase: 0, totalCost: 0, minMargin: Number.POSITIVE_INFINITY, maxMargin: Number.NEGATIVE_INFINITY }
    )

    await client.query('COMMIT')

    console.log('Purchase cost bootstrap completed successfully.')
    console.log(`Updated products: ${rows.length}`)
    console.log(`Cost range used: ${formatPct(minPct)} to ${formatPct(maxPct)} of base price`)

    if (rows.length > 0) {
      const avgMargin = ((summary.totalBase - summary.totalCost) / summary.totalBase) * 100
      console.log(`Estimated average gross margin at base price: ${avgMargin.toFixed(2)}%`)
      console.log(`Observed margin range: ${summary.minMargin.toFixed(2)}% to ${summary.maxMargin.toFixed(2)}%`)

      console.log('Sample updated products:')
      rows.slice(0, 8).forEach((row) => {
        const base = Number(row.base_price || 0)
        const cost = Number(row.purchase_cost || 0)
        const marginPct = base > 0 ? ((base - cost) / base) * 100 : 0
        console.log(
          `- #${row.product_id} ${row.name}: base=${base.toFixed(2)}, purchase_cost=${cost.toFixed(2)}, margin=${marginPct.toFixed(2)}%`
        )
      })
    }
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Purchase cost bootstrap failed:', error.message)
    process.exitCode = 1
  } finally {
    client.release()
    await pool.end()
  }
}

bootstrapPurchaseCosts()
