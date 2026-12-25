import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import { PageTransition } from '../components/MotionPrimitives';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [count, setCount] = useState(0);
  const [filters, setFilters] = useState({ categories: [], brands: [], sizes: [], colors: [] });
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');

  const page = Number(searchParams.get('page') || 1);
  const category = searchParams.get('category') || '';
  const brand = searchParams.get('brand') || '';
  const size = searchParams.get('size') || '';
  const color = searchParams.get('color') || '';
  const minPrice = searchParams.get('min_price') || '';
  const maxPrice = searchParams.get('max_price') || '';
  const sort = searchParams.get('sort') || 'newest';
  const collection = searchParams.get('collection') || '';
  const search = searchParams.get('search') || '';

  useEffect(() => {
    api.get('/filters/').then((res) => setFilters(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    const params = Object.fromEntries(searchParams.entries());
    api.get('/products/', { params })
      .then((res) => {
        setProducts(res.data.results || []);
        setCount(res.data.count || 0);
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [searchParams]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearAll = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam('search', searchInput.trim());
  };

  const totalPages = Math.max(1, Math.ceil(count / 12));
  const headingMap = {
    new: 'New Arrivals',
    bestseller: 'Best Sellers',
    trending: 'Trending Footwear',
    featured: 'Featured Collection',
    sale: 'Seasonal Offers',
  };
  const pageTitle = headingMap[collection] || 'All Footwear';
  const hasActiveFilters = Boolean(category || brand || size || color || minPrice || maxPrice || search || collection);

  return (
    <PageTransition>
      <div className="page-header">
        <div className="container">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Shop</span>
          </div>
          <h1 className="page-title">{pageTitle}</h1>
          <p className="text-muted" style={{ fontSize: 13.5, marginTop: 4 }}>
            {count} {count === 1 ? 'pair' : 'pairs'} available
          </p>
        </div>
      </div>

      <div className="container shop-layout">
        <aside className="filter-sidebar" aria-label="Filters">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}>
              <SlidersHorizontal size={14} /> Filters
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAll}
                style={{ background: 'none', border: 'none', fontSize: 12, color: 'var(--accent-warm)', textDecoration: 'underline' }}
              >
                Clear all
              </button>
            )}
          </div>

          {/* Search */}
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 6 }}>
            <input
              type="text"
              className="form-input"
              style={{ height: 36, fontSize: 13 }}
              placeholder="Search shoes..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary btn-sm" aria-label="Apply search">
              <Search size={14} />
            </button>
          </form>

          {/* Category */}
          <div>
            <div className="filter-group-title">Category</div>
            <label className="filter-option">
              <input type="radio" name="category" checked={!category} onChange={() => updateParam('category', '')} />
              <span>All Categories</span>
            </label>
            {filters.categories.map((cat) => (
              <label key={cat.id} className="filter-option">
                <input
                  type="radio"
                  name="category"
                  checked={category === cat.slug}
                  onChange={() => updateParam('category', cat.slug)}
                />
                <span style={{ flex: 1 }}>{cat.name}</span>
                <span className="text-caption">{cat.product_count}</span>
              </label>
            ))}
          </div>

          {/* Brand */}
          <div>
            <div className="filter-group-title">Brand</div>
            <label className="filter-option">
              <input type="radio" name="brand" checked={!brand} onChange={() => updateParam('brand', '')} />
              <span>All Brands</span>
            </label>
            {filters.brands.map((b) => (
              <label key={b.id} className="filter-option">
                <input
                  type="radio"
                  name="brand"
                  checked={brand === b.slug}
                  onChange={() => updateParam('brand', b.slug)}
                />
                <span style={{ flex: 1 }}>{b.name}</span>
                <span className="text-caption">{b.product_count}</span>
              </label>
            ))}
          </div>

          {/* Price Range */}
          <div>
            <div className="filter-group-title">Price Range (₹)</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <input
                type="number"
                className="form-input"
                style={{ height: 34, fontSize: 13 }}
                placeholder="Min"
                value={minPrice}
                onChange={(e) => updateParam('min_price', e.target.value)}
              />
              <input
                type="number"
                className="form-input"
                style={{ height: 34, fontSize: 13 }}
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => updateParam('max_price', e.target.value)}
              />
            </div>
          </div>

          {/* Size */}
          <div>
            <div className="filter-group-title">Shoe Size</div>
            <div className="size-chip-grid">
              {filters.sizes.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`size-chip ${size === s.label ? 'active' : ''}`}
                  onClick={() => updateParam('size', size === s.label ? '' : s.label)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Color */}
          <div>
            <div className="filter-group-title">Color</div>
            <div className="color-chip-row">
              {filters.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  className={`color-chip ${color === c.name ? 'active' : ''}`}
                  title={c.name}
                  aria-label={c.name}
                  onClick={() => updateParam('color', color === c.name ? '' : c.name)}
                >
                  <span style={{ backgroundColor: c.hex }} />
                </button>
              ))}
            </div>
          </div>
        </aside>

        <div>
          <div className="shop-toolbar">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {search && (
                <button type="button" className="badge badge-muted" style={{ border: 'none', cursor: 'pointer' }} onClick={() => updateParam('search', '')}>
                  “{search}” <X size={11} />
                </button>
              )}
              {category && (
                <button type="button" className="badge badge-muted" style={{ border: 'none', cursor: 'pointer' }} onClick={() => updateParam('category', '')}>
                  {category} <X size={11} />
                </button>
              )}
              {brand && (
                <button type="button" className="badge badge-muted" style={{ border: 'none', cursor: 'pointer' }} onClick={() => updateParam('brand', '')}>
                  {brand} <X size={11} />
                </button>
              )}
              {size && (
                <button type="button" className="badge badge-muted" style={{ border: 'none', cursor: 'pointer' }} onClick={() => updateParam('size', '')}>
                  {size} <X size={11} />
                </button>
              )}
              {color && (
                <button type="button" className="badge badge-muted" style={{ border: 'none', cursor: 'pointer' }} onClick={() => updateParam('color', '')}>
                  {color} <X size={11} />
                </button>
              )}
            </div>

            <select
              className="form-select"
              style={{ width: 196, height: 36, fontSize: 13 }}
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              aria-label="Sort footwear"
            >
              <option value="newest">Sort: Newest Arrivals</option>
              <option value="popularity">Sort: Popularity</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          {loading ? (
            <div className="product-grid-3">
              {[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{ height: 320 }} />)}
            </div>
          ) : products.length === 0 ? (
            <div className="empty-state card">
              <h3>No footwear matches your filters</h3>
              <p style={{ fontSize: 13.5, marginBottom: 16 }}>Try adjusting your size, color, or price range.</p>
              <button type="button" className="btn btn-secondary btn-sm" onClick={clearAll}>
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="product-grid-3">
                {products.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>

              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 1}
                    onClick={() => updateParam('page', String(page - 1))}
                  >
                    <ChevronLeft size={14} /> Prev
                  </button>
                  <span className="text-muted" style={{ fontSize: 13, padding: '0 8px' }}>
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page >= totalPages}
                    onClick={() => updateParam('page', String(page + 1))}
                  >
                    Next <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
