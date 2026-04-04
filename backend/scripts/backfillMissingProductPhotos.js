import pool from '../config/database.js'

const IMAGE_POOL = {
  cpu: [
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=900&h=900&fit=crop',
    'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=900&h=900&fit=crop'
  ],
  gpu: [
    'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=900&h=900&fit=crop',
    'https://images.unsplash.com/photo-1593642532973-d31b6557fa68?w=900&h=900&fit=crop'
  ],
  ram: [
    'https://images.unsplash.com/photo-1562976540-1502c2145186?w=900&h=900&fit=crop'
  ],
  storage: [
    'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=900&h=900&fit=crop'
  ],
  motherboard: [
    'https://images.unsplash.com/photo-1518773553398-650c184e0bb3?w=900&h=900&fit=crop'
  ],
  psu: [
    'https://images.unsplash.com/photo-1625842268584-8f3296236761?w=900&h=900&fit=crop'
  ],
  case: [
    'https://images.unsplash.com/photo-1624705002806-5d72df19c3d2?w=900&h=900&fit=crop'
  ],
  cooler: [
    'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?w=900&h=900&fit=crop'
  ],
  peripheral: [
    'https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=900&h=900&fit=crop'
  ],
  monitor: [
    'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=900&h=900&fit=crop'
  ],
  fallback: [
    'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=900&h=900&fit=crop'
  ]
}

const hash = (value) => {
  const text = String(value || '')
  let h = 0
  for (let i = 0; i < text.length; i += 1) {
    h = (h * 31 + text.charCodeAt(i)) >>> 0
  }
  return h
}

const pickBySeed = (arr, seed) => arr[hash(seed) % arr.length]

const bucketForKeyword = (keyword) => {
  const k = keyword.toLowerCase()
  if (/ryzen|core\s*i\d|core ultra|threadripper|cpu|processor/.test(k)) return IMAGE_POOL.cpu
  if (/rtx|gtx|radeon|arc\s*a\d|geforce|gpu|graphics/.test(k)) return IMAGE_POOL.gpu
  if (/ddr|ram|memory|trident|vengeance/.test(k)) return IMAGE_POOL.ram
  if (/ssd|hdd|nvme|storage|sn\d|990 pro/.test(k)) return IMAGE_POOL.storage
  if (/motherboard|x670|z790|b650|b760|h610|rog strix|maximus/.test(k)) return IMAGE_POOL.motherboard
  if (/psu|power supply|rm\d|watt/.test(k)) return IMAGE_POOL.psu
  if (/case|chassis|tower|o11|h7 flow/.test(k)) return IMAGE_POOL.case
  if (/cooler|liquid freezer|aio|nh-d15|fan/.test(k)) return IMAGE_POOL.cooler
  if (/monitor|odyssey|ultragear|proart|m27q|display/.test(k)) return IMAGE_POOL.monitor
  if (/keyboard|mouse|headset|peripheral|logitech|razer|keychron/.test(k)) return IMAGE_POOL.peripheral
  return IMAGE_POOL.fallback
}

const choose = (row) => {
  const keyword = [row.brand, row.model, row.name].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
  return pickBySeed(bucketForKeyword(keyword), keyword || row.product_id)
}

async function backfillMissingProductPhotos() {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const { rows } = await client.query(`
      SELECT p.product_id, p.name, p.brand, p.model, p.category_id,
             pi.image_id, pi.image_url
      FROM products p
      LEFT JOIN LATERAL (
        SELECT image_id, image_url
        FROM product_images
        WHERE product_id = p.product_id
        ORDER BY is_primary DESC, image_id ASC
        LIMIT 1
      ) pi ON true
      WHERE p.is_active = true
      ORDER BY p.product_id
    `)

    let inserted = 0
    let updated = 0

    for (const row of rows) {
      const current = String(row.image_url || '').trim()
      const hasRealUpload = current.startsWith('/uploads/')
      if (hasRealUpload) continue
      if (current && !current.includes('unsplash.com')) continue

      const nextUrl = choose(row)

      if (row.image_id) {
        await client.query(
          `UPDATE product_images SET image_url = $1, is_primary = true WHERE image_id = $2`,
          [nextUrl, row.image_id]
        )
        updated += 1
      } else {
        await client.query(
          `INSERT INTO product_images (product_id, image_url, is_primary, display_order)
           VALUES ($1, $2, true, 0)`,
          [row.product_id, nextUrl]
        )
        inserted += 1
      }
    }

    await client.query('COMMIT')
    console.log(`Backfill done. Inserted: ${inserted}, Updated: ${updated}`)
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Backfill failed:', error)
    process.exitCode = 1
  } finally {
    client.release()
    await pool.end()
  }
}

backfillMissingProductPhotos()
