import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import pool from '../config/database.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const SOURCE_DIR = path.join(__dirname, '..', 'product_images', 'originals')
const TARGET_DIR = path.join(__dirname, '..', 'uploads', 'products')

const SUPPORTED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp'])

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true })
  }
}

const getFiles = () => {
  if (!fs.existsSync(SOURCE_DIR)) return []
  return fs
    .readdirSync(SOURCE_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => SUPPORTED_EXTENSIONS.has(path.extname(name).toLowerCase()))
}

const buildProductLookup = async (client) => {
  const { rows } = await client.query('SELECT product_id, name, brand, model FROM products ORDER BY product_id')

  const byId = new Map()
  const bySlug = new Map()

  for (const row of rows) {
    byId.set(String(row.product_id), row)

    const candidates = [
      row.name,
      [row.brand, row.model].filter(Boolean).join(' '),
      [row.brand, row.name].filter(Boolean).join(' ')
    ]

    for (const candidate of candidates) {
      const slug = slugify(candidate)
      if (!slug) continue
      if (!bySlug.has(slug)) {
        bySlug.set(slug, row)
      }
    }
  }

  return { byId, bySlug }
}

const resolveProduct = (baseName, lookup) => {
  const idMatch = baseName.match(/^(\d+)$/)
  if (idMatch && lookup.byId.has(idMatch[1])) {
    return lookup.byId.get(idMatch[1])
  }

  const slug = slugify(baseName)
  if (lookup.bySlug.has(slug)) {
    return lookup.bySlug.get(slug)
  }

  return null
}

const copyToUploads = (fileName, productId) => {
  const ext = path.extname(fileName).toLowerCase()
  const sourcePath = path.join(SOURCE_DIR, fileName)
  const targetName = `product-${Date.now()}-${productId}${ext}`
  const targetPath = path.join(TARGET_DIR, targetName)

  fs.copyFileSync(sourcePath, targetPath)
  return `/uploads/products/${targetName}`
}

async function importOriginalProductImages() {
  ensureDir(TARGET_DIR)

  const files = getFiles()
  if (!files.length) {
    console.log('No source images found. Add files to backend/product_images/originals.')
    await pool.end()
    return
  }

  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const lookup = await buildProductLookup(client)

    let imported = 0
    let skipped = 0

    for (const fileName of files) {
      const baseName = path.parse(fileName).name
      const product = resolveProduct(baseName, lookup)

      if (!product) {
        skipped += 1
        console.log(`Skipped ${fileName} (no product match).`)
        continue
      }

      const imageUrl = copyToUploads(fileName, product.product_id)

      await client.query(
        `UPDATE product_images
         SET is_primary = false
         WHERE product_id = $1`,
        [product.product_id]
      )

      await client.query(
        `INSERT INTO product_images (product_id, image_url, is_primary, display_order)
         VALUES ($1, $2, true, 0)`,
        [product.product_id, imageUrl]
      )

      imported += 1
      console.log(`Imported ${fileName} -> product ${product.product_id} (${product.name})`)
    }

    await client.query('COMMIT')
    console.log(`Done. Imported: ${imported}, Skipped: ${skipped}`)
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Import failed:', error)
    process.exitCode = 1
  } finally {
    client.release()
    await pool.end()
  }
}

importOriginalProductImages()
