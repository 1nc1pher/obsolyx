const API_BASE = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'

export const FALLBACK_PRODUCT_IMAGE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'><rect width='600' height='600' fill='%23242937'/><rect x='70' y='120' width='460' height='300' rx='26' fill='%23323a4d' stroke='%23424d66' stroke-width='4'/><circle cx='195' cy='245' r='42' fill='%23576380'/><rect x='258' y='198' width='220' height='18' rx='9' fill='%23576380'/><rect x='258' y='238' width='178' height='18' rx='9' fill='%23576380'/><rect x='258' y='278' width='146' height='18' rx='9' fill='%23576380'/><rect x='120' y='450' width='360' height='16' rx='8' fill='%23424d66'/><text x='300' y='525' text-anchor='middle' fill='%239aa6bf' font-family='Segoe UI, Arial, sans-serif' font-size='34' font-weight='700'>No Product Image</text></svg>"

const productTitle = (item) => {
  const brand = String(item?.brand || item?.product_brand || '').trim()
  const model = String(item?.model || '').trim()
  const name = String(item?.name || item?.product_name || '').trim()

  const label = [brand, model].filter(Boolean).join(' ').trim() || name || 'Product'
  return label.replace(/\s+/g, ' ').slice(0, 42)
}

const productKeyword = (item) => {
  const brand = String(item?.brand || item?.product_brand || '').trim()
  const model = String(item?.model || '').trim()
  const name = String(item?.name || item?.product_name || '').trim()
  return [brand, model, name].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
}

const hash = (value) => {
  const text = String(value || '')
  let h = 0
  for (let i = 0; i < text.length; i += 1) {
    h = (h * 31 + text.charCodeAt(i)) >>> 0
  }
  return h
}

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

export const getProductNameImageUrl = (item) => {
  const keyword = productKeyword(item)
  if (!keyword) return ''
  return pickBySeed(bucketForKeyword(keyword), keyword)
}

export const getProductPlaceholderImage = (item) => {
  const label = productTitle(item)
  const safeLabel = label
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'><rect width='600' height='600' fill='#242937'/><rect x='70' y='120' width='460' height='300' rx='26' fill='#323a4d' stroke='#424d66' stroke-width='4'/><circle cx='195' cy='245' r='42' fill='#576380'/><rect x='258' y='198' width='220' height='18' rx='9' fill='#576380'/><rect x='258' y='238' width='178' height='18' rx='9' fill='#576380'/><rect x='258' y='278' width='146' height='18' rx='9' fill='#576380'/><rect x='120' y='450' width='360' height='16' rx='8' fill='#424d66'/><text x='300' y='515' text-anchor='middle' fill='#e8eaed' font-family='Segoe UI, Arial, sans-serif' font-size='32' font-weight='700'>${safeLabel}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const resolveImageUrl = (value) => {
  if (!value || typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed) return ''

  // Legacy seed data often stores this non-existent path.
  if (
    trimmed === '/images/products/placeholder.jpg' ||
    trimmed.includes('/images/products/placeholder')
  ) {
    return ''
  }

  // Treat unresolved legacy image folders as missing; frontend will generate per-product placeholders.
  if (trimmed.startsWith('/images/')) {
    return ''
  }

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    if (trimmed.includes('source.unsplash.com/')) return ''
    return trimmed
  }

  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return `${API_BASE}${normalized}`
}

export const getProductImageUrl = (item) => {
  if (!item) return FALLBACK_PRODUCT_IMAGE

  if (Array.isArray(item.images)) {
    const primaryImage = item.images.find((img) => img?.is_primary && img?.image_url)
    const fallbackImage = item.images.find((img) => img?.image_url)
    const fromImages = resolveImageUrl(primaryImage?.image_url || fallbackImage?.image_url)
    if (fromImages) return fromImages
  }

  const directCandidates = [
    item.image_url,
    item.product_image,
    item.first_item_image,
    item.image
  ]

  for (const candidate of directCandidates) {
    const resolved = resolveImageUrl(candidate)
    if (resolved) return resolved
  }

  const fromName = getProductNameImageUrl(item)
  if (fromName) return fromName

  return getProductPlaceholderImage(item)
}
