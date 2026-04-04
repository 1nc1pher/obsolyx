import pool from '../config/database.js'

const isSynthetic = (url) => {
  if (!url) return true
  const value = String(url).trim().toLowerCase()
  if (!value) return true
  if (value.includes('/images/products/placeholder')) return true
  if (value.startsWith('/images/')) return true
  if (value.includes('unsplash.com')) return true
  if (value.includes('via.placeholder.com')) return true
  return false
}

const isOriginal = (url) => {
  if (!url) return false
  const value = String(url).trim().toLowerCase()
  if (!value) return false
  if (value.startsWith('/uploads/')) return true
  if (value.startsWith('http://') || value.startsWith('https://')) {
    return !isSynthetic(value)
  }
  return false
}

async function fixProductImages() {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const { rows: products } = await client.query(
      `SELECT product_id FROM products ORDER BY product_id ASC`
    )

    let inserted = 0
    let promotedOriginal = 0
    let clearedSynthetic = 0

    for (const product of products) {
      const { rows: images } = await client.query(
        `SELECT image_id, image_url, is_primary
         FROM product_images
         WHERE product_id = $1
         ORDER BY is_primary DESC, image_id ASC`,
        [product.product_id]
      )

      const original = images.find((img) => isOriginal(img.image_url))

      if (!images.length) {
        await client.query(
          `INSERT INTO product_images (product_id, image_url, is_primary, display_order)
           VALUES ($1, '', true, 0)`,
          [product.product_id]
        )
        inserted += 1
        continue
      }

      if (original) {
        if (!original.is_primary) {
          await client.query(
            `UPDATE product_images
             SET is_primary = CASE WHEN image_id = $1 THEN true ELSE false END
             WHERE product_id = $2`,
            [original.image_id, product.product_id]
          )
          promotedOriginal += 1
        }

        for (const img of images) {
          if (img.image_id === original.image_id) continue
          if (!isSynthetic(img.image_url)) continue
          await client.query(
            `UPDATE product_images SET image_url = '', is_primary = false WHERE image_id = $1`,
            [img.image_id]
          )
          clearedSynthetic += 1
        }
        continue
      }

      // No true/original image exists for this product.
      // Keep one empty primary row so frontend uses deterministic product placeholder instead of random photos.
      const primary = images.find((img) => img.is_primary) || images[0]
      if (primary.image_url !== '') {
        await client.query(
          `UPDATE product_images SET image_url = '' WHERE image_id = $1`,
          [primary.image_id]
        )
        clearedSynthetic += 1
      }

      await client.query(
        `UPDATE product_images
         SET is_primary = CASE WHEN image_id = $1 THEN true ELSE false END
         WHERE product_id = $2`,
        [primary.image_id, product.product_id]
      )

      for (const img of images) {
        if (img.image_id === primary.image_id) continue
        if (img.image_url !== '') {
          await client.query(`UPDATE product_images SET image_url = '' WHERE image_id = $1`, [img.image_id])
          clearedSynthetic += 1
        }
      }
    }

    await client.query('COMMIT')
    console.log(
      `Product images normalized. Inserted empty rows: ${inserted}, Promoted originals: ${promotedOriginal}, Cleared synthetic URLs: ${clearedSynthetic}`
    )
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Failed to normalize product images:', error)
    process.exitCode = 1
  } finally {
    client.release()
    await pool.end()
  }
}

fixProductImages()
