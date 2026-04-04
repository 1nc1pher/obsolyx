import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import ProductCard from '../components/ProductCard'
import api from '../services/api'
import './Products.css'

const areFiltersEqual = (a, b) => {
  if (!a || !b) return false

  const specsA = a.specs || {}
  const specsB = b.specs || {}
  const specsAKeys = Object.keys(specsA)
  const specsBKeys = Object.keys(specsB)

  if (specsAKeys.length !== specsBKeys.length) return false
  for (const key of specsAKeys) {
    if (specsA[key] !== specsB[key]) return false
  }

  return (
    a.category === b.category &&
    a.search === b.search &&
    a.brand === b.brand &&
    a.minPrice === b.minPrice &&
    a.maxPrice === b.maxPrice &&
    a.sort === b.sort &&
    a.in_stock === b.in_stock &&
    a.on_sale === b.on_sale &&
    a.rating_min === b.rating_min &&
    a.page === b.page &&
    a.limit === b.limit
  )
}

/* ── Parse URL params into filter state ─────────────────────────────────── */
const parseFiltersFromURL = (sp) => ({
  category:   sp.get('category') || '',
  search:     sp.get('search') || '',
  brand:      sp.get('brand') || '',
  minPrice:   sp.get('minPrice') || '',
  maxPrice:   sp.get('maxPrice') || '',
  sort:       sp.get('sort') || 'newest',
  in_stock:   sp.get('in_stock') === 'true',
  on_sale:    sp.get('on_sale') === 'true',
  rating_min: sp.get('rating_min') || '',
  specs:      (() => { try { return JSON.parse(sp.get('specs') || '{}') } catch { return {} } })(),
  page:       parseInt(sp.get('page')) || 1,
  limit:      parseInt(sp.get('limit')) || 12,
})

/* ── Build URLSearchParams from filter state ────────────────────────────── */
const buildURLParams = (f) => {
  const p = new URLSearchParams()
  if (f.category)  p.set('category', f.category)
  if (f.search)    p.set('search', f.search)
  if (f.brand)     p.set('brand', f.brand)
  if (f.minPrice)  p.set('minPrice', f.minPrice)
  if (f.maxPrice)  p.set('maxPrice', f.maxPrice)
  if (f.sort && f.sort !== 'newest') p.set('sort', f.sort)
  if (f.in_stock)  p.set('in_stock', 'true')
  if (f.on_sale)   p.set('on_sale', 'true')
  if (f.rating_min) p.set('rating_min', f.rating_min)
  if (Object.keys(f.specs).length) p.set('specs', JSON.stringify(f.specs))
  if (f.page > 1)   p.set('page', String(f.page))
  if (f.limit !== 12) p.set('limit', String(f.limit))
  return p
}

/* ══════════════════════════════════════════════════════════════════════════ */
function Products() {
  const [searchParams, setSearchParams] = useSearchParams()

  // Data
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 0 })
  const [facets, setFacets] = useState(null)

  // Filters — single source of truth
  const [filters, setFilters] = useState(() => parseFiltersFromURL(searchParams))

  // Local price inputs (pushed on blur / Enter to avoid re-fetch per keystroke)
  const [priceMin, setPriceMin] = useState(filters.minPrice)
  const [priceMax, setPriceMax] = useState(filters.maxPrice)

  // UI
  const [showMobileFilters, setShowMobileFilters] = useState(false)
  const [brandSearch, setBrandSearch] = useState('')
  const [collapsed, setCollapsed] = useState({})
  const [showAllBrands, setShowAllBrands] = useState(false)

  /* ── URL ↔ State sync ───────────────────────────────────────────────── */

  // When filters change → update URL + fetch
  useEffect(() => {
    const nextParams = buildURLParams(filters)
    if (nextParams.toString() !== searchParams.toString()) {
      setSearchParams(nextParams, { replace: true })
    }
    fetchProducts()
  }, [filters])

  // When URL changes externally (back / forward) → update state
  useEffect(() => {
    const parsed = parseFiltersFromURL(searchParams)
    setPriceMin(parsed.minPrice)
    setPriceMax(parsed.maxPrice)

    setFilters((prev) => (areFiltersEqual(prev, parsed) ? prev : parsed))
  }, [searchParams])

  // Refetch facets when category changes
  useEffect(() => { fetchFacets() }, [filters.category])

  /* ── Data fetching ──────────────────────────────────────────────────── */

  const fetchProducts = async () => {
    try {
      setLoading(true)
      const params = {}
      if (filters.category)  params.category = filters.category
      if (filters.search)    params.search = filters.search
      if (filters.brand)     params.brand = filters.brand
      if (filters.minPrice)  params.minPrice = filters.minPrice
      if (filters.maxPrice)  params.maxPrice = filters.maxPrice
      if (filters.sort)      params.sort = filters.sort
      if (filters.in_stock)  params.in_stock = true
      if (filters.on_sale)   params.on_sale = true
      if (filters.rating_min) params.rating_min = filters.rating_min
      if (Object.keys(filters.specs).length) params.specs = JSON.stringify(filters.specs)
      params.page  = filters.page
      params.limit = filters.limit

      const res = await api.get('/products', { params })
      setProducts(res.data.products || res.data || [])
      setPagination(res.data.pagination || { page: 1, limit: 12, total: 0, totalPages: 0 })
    } catch (err) {
      console.error('Error fetching products:', err)
      setProducts([])
    } finally {
      setLoading(false)
    }
  }

  const fetchFacets = async () => {
    try {
      const params = filters.category ? { category: filters.category } : {}
      const res = await api.get('/products/filters', { params })
      setFacets(res.data)
    } catch (err) {
      console.error('Error fetching facets:', err)
    }
  }

  /* ── Filter helpers ─────────────────────────────────────────────────── */

  const updateFilter = (key, value) =>
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }))

  const toggleBrand = (name) => {
    const list = filters.brand ? filters.brand.split(',') : []
    const idx = list.indexOf(name)
    if (idx >= 0) list.splice(idx, 1); else list.push(name)
    updateFilter('brand', list.filter(Boolean).join(','))
  }

  const updateSpec = (key, value) => {
    setFilters(prev => {
      const next = { ...prev.specs }
      if (next[key] === value) delete next[key]; else next[key] = value
      return { ...prev, specs: next, page: 1 }
    })
  }

  const commitPrice = () => {
    setFilters(prev => ({ ...prev, minPrice: priceMin, maxPrice: priceMax, page: 1 }))
  }

  const handlePriceKey = (e) => { if (e.key === 'Enter') commitPrice() }

  const setPage = (p) => {
    setFilters(prev => ({ ...prev, page: p }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const clearFilters = () => {
    setFilters({
      category: '', search: '', brand: '', minPrice: '', maxPrice: '',
      sort: 'newest', in_stock: false, on_sale: false, rating_min: '',
      specs: {}, page: 1, limit: 12,
    })
    setPriceMin(''); setPriceMax('')
    setBrandSearch('')
  }

  const removeChip = (key, value) => {
    if (key === 'brand') {
      const next = filters.brand.split(',').filter(b => b !== value).join(',')
      updateFilter('brand', next)
    } else if (key === 'spec') {
      const next = { ...filters.specs }; delete next[value]
      setFilters(prev => ({ ...prev, specs: next, page: 1 }))
    } else if (key === 'in_stock' || key === 'on_sale') {
      updateFilter(key, false)
    } else if (key === 'price') {
      setPriceMin(''); setPriceMax('')
      setFilters(prev => ({ ...prev, minPrice: '', maxPrice: '', page: 1 }))
    } else {
      updateFilter(key, '')
    }
  }

  const toggle = (g) => setCollapsed(prev => ({ ...prev, [g]: !prev[g] }))

  /* ── Derived values ─────────────────────────────────────────────────── */

  const selectedBrands = filters.brand ? filters.brand.split(',') : []

  const filteredBrands = (facets?.brands || [])
    .filter(b => b.brand.toLowerCase().includes(brandSearch.toLowerCase()))

  const visibleBrands = showAllBrands ? filteredBrands : filteredBrands.slice(0, 12)

  // Active filter chips
  const chips = []
  if (filters.category && facets) {
    const cat = facets.categories?.find(c => String(c.category_id) === filters.category)
    chips.push({ key: 'category', value: filters.category, label: cat?.name || `Category ${filters.category}` })
  }
  if (filters.search) chips.push({ key: 'search', value: filters.search, label: `"${filters.search}"` })
  selectedBrands.forEach(b => chips.push({ key: 'brand', value: b, label: b }))
  if (filters.minPrice || filters.maxPrice) {
    const l = filters.minPrice && filters.maxPrice
      ? `$${filters.minPrice} – $${filters.maxPrice}`
      : filters.minPrice ? `From $${filters.minPrice}` : `Up to $${filters.maxPrice}`
    chips.push({ key: 'price', value: '', label: l })
  }
  if (filters.in_stock) chips.push({ key: 'in_stock', value: true, label: 'In Stock' })
  if (filters.on_sale) chips.push({ key: 'on_sale', value: true, label: 'On Sale' })
  if (filters.rating_min) chips.push({ key: 'rating_min', value: filters.rating_min, label: `${filters.rating_min}+ Stars` })
  Object.entries(filters.specs).forEach(([k, v]) => {
    chips.push({ key: 'spec', value: k, label: `${formatSpecLabel(k)}: ${v}` })
  })

  const sortOptions = [
    { value: 'newest',        label: 'Newest First' },
    { value: 'price_asc',     label: 'Price: Low → High' },
    { value: 'price_desc',    label: 'Price: High → Low' },
    { value: 'rating',        label: 'Top Rated' },
    { value: 'name_asc',      label: 'Name A–Z' },
    { value: 'best_selling',  label: 'Best Selling' },
    { value: 'most_reviewed', label: 'Most Reviewed' },
    ...(filters.search ? [{ value: 'relevance', label: 'Relevance' }] : []),
  ]

  const pageNumbers = getPageNumbers(pagination.page, pagination.totalPages)

  /* ── Render ─────────────────────────────────────────────────────────── */
  return (
    <div className="products-page">
      <div className="container">

        {/* ── Header ─────────────────────────────────────────────────── */}
        <div className="products-header">
          <div className="products-header-left">
            <h1 className="page-title">
              {filters.search
                ? `Search: "${filters.search}"`
                : filters.category && facets
                  ? facets.categories?.find(c => String(c.category_id) === filters.category)?.name || 'Products'
                  : 'All Products'}
            </h1>
            <p className="results-count">
              {pagination.total} product{pagination.total !== 1 ? 's' : ''} found
            </p>
          </div>
          <div className="products-header-right">
            <button className="filter-toggle-btn" onClick={() => setShowMobileFilters(v => !v)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/>
                <line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/>
                <line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/>
                <line x1="17" y1="16" x2="23" y2="16"/>
              </svg>
              Filters
              {chips.length > 0 && <span className="filter-badge">{chips.length}</span>}
            </button>
            <select className="sort-select" value={filters.sort}
              onChange={e => updateFilter('sort', e.target.value)}>
              {sortOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        {/* ── Active filter chips ────────────────────────────────────── */}
        {chips.length > 0 && (
          <div className="filter-chips">
            {chips.map((c, i) => (
              <button key={`${c.key}-${c.value}-${i}`} className="filter-chip"
                onClick={() => removeChip(c.key, c.value)}>
                {c.label}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            ))}
            <button className="chip-clear-all" onClick={clearFilters}>Clear All</button>
          </div>
        )}

        <div className="products-layout">

          {/* ══════════ SIDEBAR ══════════════════════════════════════════ */}
          <aside className={`filters-sidebar ${showMobileFilters ? 'show' : ''}`}>
            <div className="filters-header">
              <h3>Filters</h3>
              <div className="filters-header-actions">
                <button className="clear-filters-btn" onClick={clearFilters}>Clear All</button>
                <button className="close-filters-btn" onClick={() => setShowMobileFilters(false)}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>
            </div>

            {/* Category */}
            <FilterGroup title="Category" collapsed={collapsed.category} onToggle={() => toggle('category')}>
              <div className="filter-options">
                <label className="filter-option">
                  <input type="radio" name="category" checked={!filters.category}
                    onChange={() => updateFilter('category', '')} />
                  <span>All Categories</span>
                </label>
                {(facets?.categories || []).map(cat => (
                  <label key={cat.category_id} className="filter-option">
                    <input type="radio" name="category"
                      checked={filters.category === String(cat.category_id)}
                      onChange={() => updateFilter('category', String(cat.category_id))} />
                    <span>{cat.name}</span>
                    <span className="filter-count">{cat.product_count}</span>
                  </label>
                ))}
              </div>
            </FilterGroup>

            {/* Brand (multi-select checkboxes) */}
            <FilterGroup title="Brand" collapsed={collapsed.brand} onToggle={() => toggle('brand')}>
              {filteredBrands.length > 12 && (
                <input type="text" className="filter-search-input"
                  placeholder="Search brands…" value={brandSearch}
                  onChange={e => setBrandSearch(e.target.value)} />
              )}
              <div className="filter-options">
                {visibleBrands.map(b => (
                  <label key={b.brand} className="filter-option">
                    <input type="checkbox"
                      checked={selectedBrands.includes(b.brand)}
                      onChange={() => toggleBrand(b.brand)} />
                    <span>{b.brand}</span>
                    <span className="filter-count">{b.count}</span>
                  </label>
                ))}
              </div>
              {filteredBrands.length > 12 && (
                <button className="show-more-btn"
                  onClick={() => setShowAllBrands(v => !v)}>
                  {showAllBrands ? 'Show less' : `+${filteredBrands.length - 12} more`}
                </button>
              )}
            </FilterGroup>

            {/* Price Range */}
            <FilterGroup title="Price Range" collapsed={collapsed.price} onToggle={() => toggle('price')}>
              {facets?.priceRange && (
                <p className="price-range-hint">
                  ${parseFloat(facets.priceRange.min).toFixed(0)} – ${parseFloat(facets.priceRange.max).toFixed(0)} available
                </p>
              )}
              <div className="price-inputs">
                <input type="number" className="price-input" placeholder="Min"
                  value={priceMin}
                  onChange={e => setPriceMin(e.target.value)}
                  onBlur={commitPrice} onKeyDown={handlePriceKey} />
                <span className="price-separator">to</span>
                <input type="number" className="price-input" placeholder="Max"
                  value={priceMax}
                  onChange={e => setPriceMax(e.target.value)}
                  onBlur={commitPrice} onKeyDown={handlePriceKey} />
              </div>
            </FilterGroup>

            {/* Availability */}
            <FilterGroup title="Availability" collapsed={collapsed.availability} onToggle={() => toggle('availability')}>
              <div className="filter-options">
                <label className="filter-option">
                  <input type="checkbox" checked={filters.in_stock}
                    onChange={() => updateFilter('in_stock', !filters.in_stock)} />
                  <span>In Stock Only</span>
                  {facets?.stockCounts && (
                    <span className="filter-count">{facets.stockCounts.in_stock}</span>
                  )}
                </label>
                <label className="filter-option">
                  <input type="checkbox" checked={filters.on_sale}
                    onChange={() => updateFilter('on_sale', !filters.on_sale)} />
                  <span>On Sale</span>
                </label>
              </div>
            </FilterGroup>

            {/* Rating */}
            <FilterGroup title="Rating" collapsed={collapsed.rating} onToggle={() => toggle('rating')}>
              <div className="filter-options">
                {[4, 3, 2, 1].map(r => (
                  <label key={r} className={`filter-option rating-option ${filters.rating_min === String(r) ? 'active' : ''}`}>
                    <input type="radio" name="rating"
                      checked={filters.rating_min === String(r)}
                      onChange={() => updateFilter('rating_min', filters.rating_min === String(r) ? '' : String(r))} />
                    <span className="rating-stars">
                      {[1,2,3,4,5].map(i => (
                        <span key={i} className={`star ${i <= r ? 'filled' : ''}`}>★</span>
                      ))}
                    </span>
                    <span className="rating-up-label">&amp; up</span>
                  </label>
                ))}
              </div>
            </FilterGroup>

            {/* Dynamic Specs (only when a category is selected) */}
            {filters.category && facets?.specs && Object.keys(facets.specs).length > 0 && (
              <>
                <div className="specs-divider"><span>Specifications</span></div>
                {Object.entries(facets.specs)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([specKey, values]) => (
                    <FilterGroup key={specKey}
                      title={formatSpecLabel(specKey)}
                      collapsed={collapsed[`spec_${specKey}`]}
                      onToggle={() => toggle(`spec_${specKey}`)}>
                      <div className="filter-options">
                        {values.slice(0, 12).map(val => (
                          <label key={val} className="filter-option">
                            <input type="radio" name={`spec_${specKey}`}
                              checked={filters.specs[specKey] === val}
                              onChange={() => updateSpec(specKey, val)} />
                            <span>{val}</span>
                          </label>
                        ))}
                        {values.length > 12 && (
                          <span className="spec-overflow">+{values.length - 12} more</span>
                        )}
                      </div>
                    </FilterGroup>
                  ))}
              </>
            )}

            {/* Mobile apply */}
            <div className="mobile-filter-apply">
              <button className="btn btn-primary" onClick={() => setShowMobileFilters(false)}>
                Show {pagination.total} Product{pagination.total !== 1 ? 's' : ''}
              </button>
            </div>
          </aside>

          {/* ══════════ MAIN ════════════════════════════════════════════ */}
          <div className="products-main">
            {loading ? (
              <div className="loading"><div className="spinner"></div></div>
            ) : products.length > 0 ? (
              <>
                {/* Toolbar */}
                <div className="products-toolbar">
                  <span className="showing-text">
                    Showing {(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total}
                  </span>
                  <select className="per-page-select" value={filters.limit}
                    onChange={e => updateFilter('limit', parseInt(e.target.value))}>
                    <option value={12}>12 / page</option>
                    <option value={24}>24 / page</option>
                    <option value={48}>48 / page</option>
                  </select>
                </div>

                {/* Grid */}
                <div className="products-grid grid grid-4">
                  {products.map(p => <ProductCard key={p.product_id} product={p} />)}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="pagination">
                    <button className="page-btn" disabled={pagination.page <= 1}
                      onClick={() => setPage(pagination.page - 1)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="15 18 9 12 15 6"/>
                      </svg>
                      Prev
                    </button>
                    {pageNumbers.map((p, i) =>
                      p === '...'
                        ? <span key={`e${i}`} className="page-ellipsis">…</span>
                        : <button key={p} className={`page-btn ${p === pagination.page ? 'active' : ''}`}
                            onClick={() => setPage(p)}>{p}</button>
                    )}
                    <button className="page-btn" disabled={pagination.page >= pagination.totalPages}
                      onClick={() => setPage(pagination.page + 1)}>
                      Next
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="9 18 15 12 9 6"/>
                      </svg>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="empty-state">
                <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <h3>No products found</h3>
                <p>Try adjusting your filters or search terms</p>
                <button className="btn btn-primary" onClick={clearFilters}>Clear Filters</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile overlay */}
      {showMobileFilters && <div className="filter-overlay" onClick={() => setShowMobileFilters(false)} />}
    </div>
  )
}

/* ── Collapsible filter group ───────────────────────────────────────────── */
function FilterGroup({ title, collapsed, onToggle, children }) {
  return (
    <div className={`filter-group ${collapsed ? 'collapsed' : ''}`}>
      <button className="filter-group-header" onClick={onToggle} type="button">
        <h4>{title}</h4>
        <svg className="chevron-icon" width="16" height="16" viewBox="0 0 24 24"
          fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>
      {!collapsed && <div className="filter-group-content">{children}</div>}
    </div>
  )
}

/* ── Helpers ─────────────────────────────────────────────────────────────── */
function formatSpecLabel(key) {
  return key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
}

function getPageNumbers(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const pages = [1]
  if (current > 3) pages.push('...')
  for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i)
  if (current < total - 2) pages.push('...')
  if (total > 1) pages.push(total)
  return pages
}

export default Products
