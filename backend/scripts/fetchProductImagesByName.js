import pool from '../config/database.js'

const MAX_RESULTS = Number(process.env.LIMIT || 198)
const REQUEST_DELAY_MS = Number(process.env.DELAY_MS || 350)
const IMAGES_PER_PRODUCT = Math.min(8, Math.max(1, Number(process.env.IMAGE_COUNT || 4)))
const FORCE_REFRESH = String(process.env.FORCE_REFRESH || 'false').toLowerCase() === 'true'
const MIN_IMAGE_THRESHOLD = Math.min(IMAGES_PER_PRODUCT, Math.max(1, Number(process.env.MIN_IMAGE_THRESHOLD || 3)))

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const decodeBingField = (value) => {
  if (!value) return ''
  return value
    .replace(/\\u002f/g, '/')
    .replace(/\\\//g, '/')
    .replace(/&amp;/g, '&')
    .replace(/\\"/g, '"')
}

const getBingImageCandidates = async (query) => {
  const url = `https://www.bing.com/images/search?q=${encodeURIComponent(query)}`
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9'
    }
  })

  if (!res.ok) return []
  const html = await res.text()

  const patterns = [
    /murl&quot;:&quot;(https?:[^&]+)&quot;/gi,
    /"murl"\s*:\s*"(https?:[^"\\]+)"/gi,
    /murl\\\":\\\"(https?:[^\\]+)\\\"/gi,
    /turl&quot;:&quot;(https?:[^&]+)&quot;/gi,
    /"turl"\s*:\s*"(https?:[^"\\]+)"/gi,
    /turl\\\":\\\"(https?:[^\\]+)\\\"/gi
  ]

  const seen = new Set()
  const candidates = []

  for (const pattern of patterns) {
    let match
    while ((match = pattern.exec(html)) !== null) {
      const parsed = decodeBingField(match[1] || '').trim()
      if (!parsed || !/^https?:\/\//i.test(parsed)) continue
      if (seen.has(parsed)) continue
      seen.add(parsed)
      candidates.push(parsed)
      if (candidates.length >= IMAGES_PER_PRODUCT * 3) {
        return candidates
      }
    }
  }

  return candidates
}

async function fetchProductImagesByName() {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const { rows } = await client.query(`
      SELECT p.product_id, p.name, p.brand, p.model
      FROM products p
      WHERE p.is_active = true
      ORDER BY p.product_id ASC
      LIMIT $1
    `, [MAX_RESULTS])

    let updated = 0
    let skipped = 0
    let failed = 0

    for (const row of rows) {
      const existingRows = await client.query(
        `SELECT image_id, image_url
         FROM product_images
         WHERE product_id = $1
         ORDER BY is_primary DESC NULLS LAST, display_order ASC, image_id ASC`,
        [row.product_id]
      )

      const existingUrls = new Set(
        existingRows.rows
          .map((item) => String(item.image_url || '').trim())
          .filter(Boolean)
      )

      if (!FORCE_REFRESH && existingUrls.size >= MIN_IMAGE_THRESHOLD) {
        skipped += 1
        continue
      }

      const query = [row.brand, row.model, row.name, 'product photo'].filter(Boolean).join(' ')

      try {
        const candidates = await getBingImageCandidates(query)
        if (!candidates.length) {
          failed += 1
          console.log(`No result for ${row.product_id} ${row.name}`)
          continue
        }

        if (FORCE_REFRESH) {
          await client.query('DELETE FROM product_images WHERE product_id = $1', [row.product_id])
          existingUrls.clear()
        }

        const nextUrls = candidates.filter((url) => !existingUrls.has(url)).slice(0, IMAGES_PER_PRODUCT)

        if (!nextUrls.length && !FORCE_REFRESH) {
          skipped += 1
          continue
        }

        for (let i = 0; i < nextUrls.length; i += 1) {
          await client.query(
            `INSERT INTO product_images (product_id, image_url, is_primary, display_order)
             VALUES ($1, $2, $3, $4)`,
            [row.product_id, nextUrls[i], i === 0, i]
          )
        }

        await client.query(
          `WITH ranked AS (
             SELECT image_id,
                    ROW_NUMBER() OVER (ORDER BY is_primary DESC NULLS LAST, display_order ASC, image_id ASC) AS rn
             FROM product_images
             WHERE product_id = $1
           )
           UPDATE product_images pi
           SET is_primary = (ranked.rn = 1),
               display_order = ranked.rn - 1
           FROM ranked
           WHERE pi.image_id = ranked.image_id`,
          [row.product_id]
        )

        updated += 1
        console.log(`Updated ${row.product_id} ${row.name} with ${nextUrls.length} remote image(s)`)
      } catch (err) {
        failed += 1
        console.log(`Failed ${row.product_id} ${row.name}: ${err.message}`)
      }

      await sleep(REQUEST_DELAY_MS)
    }

    await client.query('COMMIT')
    console.log(`Done. Updated: ${updated}, Skipped: ${skipped}, Failed: ${failed}`)
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Failed to fetch product images:', error)
    process.exitCode = 1
  } finally {
    client.release()
    await pool.end()
  }
}

fetchProductImagesByName()
