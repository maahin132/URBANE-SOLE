import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Ruler, Star, X } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPrice } from '../utils/format';
import ProductCard from '../components/ProductCard';
import { PageTransition } from '../components/MotionPrimitives';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart, wishlistIds, toggleWishlist } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setLoading(true);
    setActiveImage(0);
    Promise.all([
      api.get(`/products/${slug}/`),
      api.get(`/products/${slug}/related/`),
      api.get('/sizes/'),
    ])
      .then(([prodRes, relRes, sizeRes]) => {
        const prod = prodRes.data;
        setProduct(prod);
        setRelated(relRes.data);
        setSizes(sizeRes.data);
        const firstColor = prod.variants?.[0]?.color_name || '';
        setSelectedColor(firstColor);
        const firstInStock = prod.variants?.find((v) => v.color_name === firstColor && v.stock > 0);
        setSelectedVariantId(firstInStock?.id || prod.variants?.[0]?.id || null);
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [slug]);

  const colorOptions = useMemo(() => {
    const map = new Map();
    (product?.variants || []).forEach((v) => {
      if (!map.has(v.color_name)) map.set(v.color_name, v.color_hex);
    });
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [product]);

  const sizeVariants = useMemo(() => {
    return (product?.variants || []).filter((v) => v.color_name === selectedColor);
  }, [product, selectedColor]);

  const activeVariant = useMemo(
    () => (product?.variants || []).find((v) => v.id === selectedVariantId),
    [product, selectedVariantId]
  );

  const handleColorSelect = (colorName) => {
    setSelectedColor(colorName);
    const matches = (product?.variants || []).filter((v) => v.color_name === colorName);
    const firstAvail = matches.find((v) => v.stock > 0) || matches[0];
    setSelectedVariantId(firstAvail?.id || null);
  };

  const handleAddToCart = async () => {
    if (!activeVariant || activeVariant.stock < 1) {
      showToast('Please select an in-stock size.', 'error');
      return;
    }
    setAdding(true);
    try {
      await addToCart(activeVariant.id, 1, true);
      showToast(`Added ${product.name} (${activeVariant.size.label}) to bag`);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    if (!user) {
      showToast('Sign in to manage your wishlist.');
      navigate('/login');
      return;
    }
    try {
      const added = await toggleWishlist(product.id);
      showToast(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch {
      showToast('Unable to update wishlist', 'error');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      await api.post(`/products/${slug}/reviews/`, reviewForm);
      const updated = await api.get(`/products/${slug}/`);
      setProduct(updated.data);
      setReviewForm({ rating: 5, title: '', comment: '' });
      showToast('Review submitted. Thank you.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="container pdp-grid">
        <div className="skeleton" style={{ aspectRatio: '1/1' }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="skeleton" style={{ height: 28, width: '65%' }} />
          <div className="skeleton" style={{ height: 22, width: '35%' }} />
          <div className="skeleton" style={{ height: 100 }} />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container empty-state">
        <h3>Product not found</h3>
        <Link to="/shop" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>Back to Shop</Link>
      </div>
    );
  }

  const images = product.images || [];
  const hasDiscount = Number(product.discount_percent) > 0;
  const isWishlisted = wishlistIds.includes(product.id);

  return (
    <PageTransition>
      <div className="container" style={{ paddingTop: 22 }}>
        <div className="breadcrumbs">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to={`/shop?category=${product.category?.slug}`}>{product.category?.name}</Link>
          <span>/</span>
          <span>{product.name}</span>
        </div>

        <div className="pdp-grid">
          {/* Gallery */}
          <div>
            <div className="pdp-gallery-main">
              <AnimatePresence mode="wait">
                {images[activeImage] ? (
                  <motion.img
                    key={images[activeImage].id}
                    src={images[activeImage].image}
                    alt={images[activeImage].alt_text || product.name}
                    initial={{ opacity: 0.25, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.25 }}
                    transition={{ duration: 0.28 }}
                  />
                ) : (
                  <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink-muted)' }}>
                    No Image
                  </div>
                )}
              </AnimatePresence>
            </div>
            {images.length > 1 && (
              <div className="pdp-thumbs">
                {images.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    className={`pdp-thumb ${i === activeImage ? 'active' : ''}`}
                    onClick={() => setActiveImage(i)}
                  >
                    <img src={img.image} alt={img.alt_text || product.name} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="pdp-info">
            <div>
              <div className="product-card-brand" style={{ marginBottom: 4 }}>{product.brand?.name} · {product.gender}</div>
              <h1 className="pdp-title">{product.name}</h1>
              {product.review_count > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, fontSize: 13 }}>
                  <span className="stars">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={13} fill={i < Math.round(product.avg_rating) ? 'currentColor' : 'none'} />
                    ))}
                  </span>
                  <span className="text-muted">{product.avg_rating} ({product.review_count} reviews)</span>
                </div>
              )}
            </div>

            <div className="pdp-price-block">
              <span className="pdp-price">{formatPrice(activeVariant?.unit_price || product.sale_price)}</span>
              {hasDiscount && (
                <>
                  <span className="price-old">{formatPrice(product.price)}</span>
                  <span className="badge badge-sale">Save {Math.round(Number(product.discount_percent))}%</span>
                </>
              )}
            </div>

            <p className="text-muted" style={{ fontSize: 14, lineHeight: 1.65 }}>
              {product.description}
            </p>

            {/* Color selector */}
            {colorOptions.length > 0 && (
              <div>
                <div className="form-label" style={{ marginBottom: 8 }}>
                  Color: <strong style={{ color: 'var(--ink)' }}>{selectedColor}</strong>
                </div>
                <div className="color-chip-row">
                  {colorOptions.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      className={`color-chip ${selectedColor === c.name ? 'active' : ''}`}
                      onClick={() => handleColorSelect(c.name)}
                      title={c.name}
                    >
                      <span style={{ backgroundColor: c.hex }} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size selector */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="form-label">Select Size</span>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', fontSize: 12.5, color: 'var(--ink)', textDecoration: 'underline' }}
                >
                  <Ruler size={13} /> Size Guide
                </button>
              </div>
              <div className="size-chip-grid">
                {sizeVariants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`size-chip ${selectedVariantId === v.id ? 'active' : ''}`}
                    disabled={v.stock < 1}
                    onClick={() => setSelectedVariantId(v.id)}
                  >
                    {v.size.label}
                  </button>
                ))}
              </div>
              {activeVariant && (
                <div style={{ marginTop: 8, fontSize: 12.5, color: activeVariant.stock > 5 ? 'var(--success)' : activeVariant.stock > 0 ? 'var(--warning)' : 'var(--danger)' }}>
                  {activeVariant.stock > 5
                    ? `In stock (${activeVariant.stock} pairs available)`
                    : activeVariant.stock > 0
                      ? `Low stock — only ${activeVariant.stock} left`
                      : 'Out of stock in this size'}
                </div>
              )}
            </div>

            {/* Actions */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10 }}>
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="button"
                className="btn btn-primary btn-lg"
                disabled={adding || !activeVariant || activeVariant.stock < 1}
                onClick={handleAddToCart}
              >
                {adding ? 'Adding...' : activeVariant?.stock < 1 ? 'Out of Stock' : 'Add to Bag'}
              </motion.button>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={handleWishlist}
                aria-label="Toggle wishlist"
              >
                <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
              </button>
            </div>

            {/* Specifications */}
            <div className="pdp-specs">
              <div><span className="text-caption">Upper Material</span><div style={{ fontWeight: 500 }}>{product.material || '—'}</div></div>
              <div><span className="text-caption">Sole</span><div style={{ fontWeight: 500 }}>{product.sole_material || '—'}</div></div>
              <div><span className="text-caption">Closure</span><div style={{ fontWeight: 500 }}>{product.closure_type || '—'}</div></div>
              <div><span className="text-caption">Weight</span><div style={{ fontWeight: 500 }}>{product.weight_grams ? `${product.weight_grams} g` : '—'}</div></div>
              <div style={{ gridColumn: '1 / -1' }}>
                <span className="text-caption">Care Instructions</span>
                <div style={{ fontWeight: 500 }}>{product.care_instructions || 'Wipe gently with a dry cloth.'}</div>
              </div>
              <div><span className="text-caption">SKU</span><div style={{ fontWeight: 500 }}>{activeVariant?.sku || product.sku}</div></div>
            </div>
          </div>
        </div>

        {/* Customer Reviews */}
        <section style={{ borderTop: '1px solid var(--border)', padding: '44px 0' }}>
          <div className="admin-grid-2">
            <div>
              <h2 className="section-title" style={{ marginBottom: 18 }}>
                Customer Reviews ({product.reviews?.length || 0})
              </h2>
              {(!product.reviews || product.reviews.length === 0) ? (
                <p className="text-muted">No reviews yet. Be the first to share how these fit.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {product.reviews.map((r) => (
                    <div key={r.id} className="card" style={{ padding: 18 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span className="stars">
                          {[...Array(5)].map((_, i) => <Star key={i} size={13} fill={i < r.rating ? 'currentColor' : 'none'} />)}
                        </span>
                        <span className="text-caption">{formatDate(r.created_at)}</span>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{r.title}</div>
                      <p className="text-muted" style={{ fontSize: 13.5 }}>{r.comment}</p>
                      <div className="text-caption" style={{ marginTop: 8 }}>— {r.user_name}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <h3 style={{ fontSize: 16, marginBottom: 12 }}>Write a Review</h3>
              {!user ? (
                <p className="text-muted" style={{ fontSize: 13.5 }}>
                  Please <Link to="/login" style={{ textDecoration: 'underline', color: 'var(--ink)' }}>sign in</Link> to leave a review.
                </p>
              ) : (
                <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Rating</label>
                    <select
                      className="form-select"
                      value={reviewForm.rating}
                      onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                    >
                      <option value={5}>5 — Excellent</option>
                      <option value={4}>4 — Good</option>
                      <option value={3}>3 — Average</option>
                      <option value={2}>2 — Fair</option>
                      <option value={1}>1 — Poor</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Headline</label>
                    <input
                      className="form-input"
                      required
                      value={reviewForm.title}
                      onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                      placeholder="Great fit and soft leather"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Review</label>
                    <textarea
                      className="form-textarea"
                      required
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                      placeholder="Share details on sizing, comfort, and quality."
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={submittingReview}>
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Related Products */}
        {related.length > 0 && (
          <section style={{ borderTop: '1px solid var(--border)', padding: '44px 0 64px' }}>
            <h2 className="section-title" style={{ marginBottom: 22 }}>You May Also Like</h2>
            <div className="product-grid">
              {related.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        )}
      </div>

      {/* Size Guide Modal */}
      <AnimatePresence>
        {sizeGuideOpen && (
          <motion.div
            className="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSizeGuideOpen(false)}
          >
            <motion.div
              className="modal-card"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h3>Footwear Size Guide</h3>
                <button type="button" className="icon-btn" onClick={() => setSizeGuideOpen(false)}>
                  <X size={18} />
                </button>
              </div>
              <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 16 }}>
                Measure your foot from heel to longest toe against a wall. If between sizes, choose the larger size.
              </p>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>UK</th>
                      <th>EU</th>
                      <th>US</th>
                      <th>Foot Length (cm)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sizes.map((s) => (
                      <tr key={s.id}>
                        <td><strong>{s.label}</strong></td>
                        <td>{s.eu_size || '—'}</td>
                        <td>{s.us_size || '—'}</td>
                        <td>{s.foot_length_cm || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
