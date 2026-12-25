import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Award, RefreshCw, ShieldCheck, Truck } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../utils/format';
import ProductCard from '../components/ProductCard';
import { PageTransition, ScrollReveal } from '../components/MotionPrimitives';

const TABS = [
  { id: 'new_arrivals', label: 'New Arrivals', link: '/shop?collection=new' },
  { id: 'best_sellers', label: 'Best Sellers', link: '/shop?collection=bestseller' },
  { id: 'trending', label: 'Trending', link: '/shop?collection=trending' },
];

export default function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('new_arrivals');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    api.get('/home/')
      .then((res) => setData(res.data))
      .catch(() => showToast('Unable to load store catalog right now.', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.post('/newsletter/', { email: newsletterEmail });
      showToast(res.data.message);
      setNewsletterEmail('');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const hero = data?.hero_banners?.[0];
  const promos = data?.promo_banners || [];
  const categories = data?.categories || [];
  const spotlight = data?.featured?.[0] || data?.best_sellers?.[0];
  const activeTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];
  const activeProducts = data?.[activeTab] || [];

  return (
    <PageTransition>
      {/* 1. Framed Editorial Hero */}
      <section className="hero-v2">
        <div className="container">
          <div className="hero-v2-card">
            {hero?.image && (
              <motion.img
                src={hero.image}
                alt={hero.title}
                className="hero-v2-img"
                initial={{ scale: 1.04, opacity: 0.9 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
            <div className="hero-v2-scrim" />
            <motion.div
              className="hero-v2-content"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="hero-eyebrow">{hero?.eyebrow || 'Autumn / Winter 2026'}</span>
              <h1 className="hero-v2-title">{hero?.title || 'Architectural silhouettes built for daily wear.'}</h1>
              <p className="hero-v2-subtitle">
                {hero?.subtitle || 'Full-grain leathers, sculpted foam midsoles, and understated lines designed to stay in rotation.'}
              </p>
              <div className="hero-actions">
                <Link to={hero?.cta_link || '/shop'} className="btn btn-lg hero-btn-light">
                  {hero?.cta_label || 'Shop Collection'} <ArrowRight size={16} />
                </Link>
                <a href="#curated-drops" className="btn btn-lg hero-btn-outline">
                  Browse Drops
                </a>
              </div>
            </motion.div>

            {categories.length > 0 && (
              <div className="hero-quick-links">
                {categories.slice(0, 5).map((cat) => (
                  <Link key={cat.id} to={`/shop?category=${cat.slug}`} className="hero-pill">
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Tabbed Curated Drops (New Arrivals / Best Sellers / Trending) */}
      <section className="section" id="curated-drops">
        <div className="container">
          <div className="drops-header">
            <div>
              <div className="section-eyebrow">Curated Edit</div>
              <h2 className="section-title">Featured Footwear</h2>
            </div>

            <div className="drops-tabs" role="tablist" aria-label="Product collections">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`drops-tab ${isActive ? 'active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {tab.label}
                    {isActive && (
                      <motion.span
                        layoutId="drops-tab-indicator"
                        className="drops-tab-indicator"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="product-grid">
              {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 320 }} />)}
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                className="product-grid"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              >
                {activeProducts.map((p) => <ProductCard key={p.id} product={p} />)}
              </motion.div>
            </AnimatePresence>
          )}

          <div className="drops-footer">
            <Link to={activeTabMeta.link} className="btn btn-secondary">
              View All {activeTabMeta.label} <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Asymmetric Bento Category Grid */}
      {categories.length > 0 && (
        <section className="section-tight">
          <div className="container">
            <ScrollReveal>
              <div className="section-header">
                <div>
                  <div className="section-eyebrow">Departments</div>
                  <h2 className="section-title">Shop by Silhouette</h2>
                </div>
                <Link to="/shop" className="section-link">
                  All footwear <ArrowRight size={14} />
                </Link>
              </div>
            </ScrollReveal>

            <div className="bento-grid">
              {categories.slice(0, 5).map((cat, idx) => (
                <ScrollReveal
                  key={cat.id}
                  delay={idx * 0.05}
                  className={idx === 0 ? 'bento-item bento-lead' : 'bento-item'}
                >
                  <Link to={`/shop?category=${cat.slug}`} className="bento-card">
                    {cat.image && <img src={cat.image} alt={cat.name} loading="lazy" />}
                    <div className="bento-scrim" />
                    <div className="bento-meta">
                      <div>
                        <div className="bento-name">{cat.name}</div>
                        <div className="bento-count">{cat.product_count} {cat.product_count === 1 ? 'style' : 'styles'}</div>
                      </div>
                      <span className="bento-arrow">
                        <ArrowRight size={15} />
                      </span>
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. Product In Focus Spotlight */}
      {spotlight && (
        <section className="section">
          <div className="container">
            <ScrollReveal>
              <div className="spotlight-card">
                <Link to={`/product/${spotlight.slug}`} className="spotlight-media">
                  {spotlight.primary_image && (
                    <img src={spotlight.primary_image} alt={spotlight.name} loading="lazy" />
                  )}
                </Link>
                <div className="spotlight-body">
                  <div className="section-eyebrow">In Focus · {spotlight.brand?.name}</div>
                  <h2 className="spotlight-title">{spotlight.name}</h2>
                  <p className="text-muted" style={{ fontSize: 14.5, lineHeight: 1.7, maxWidth: 440 }}>
                    {spotlight.short_description}
                  </p>
                  <div className="price-row" style={{ marginTop: 4 }}>
                    <span style={{ fontSize: 20, fontWeight: 600 }}>{formatPrice(spotlight.sale_price)}</span>
                    {Number(spotlight.discount_percent) > 0 && (
                      <span className="price-old">{formatPrice(spotlight.price)}</span>
                    )}
                  </div>
                  {spotlight.colors?.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="text-caption">Colorway:</span>
                      <div className="swatch-row">
                        {spotlight.colors.map((c) => (
                          <span key={c.name} className="swatch-dot" style={{ backgroundColor: c.hex, width: 14, height: 14 }} title={c.name} />
                        ))}
                      </div>
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
                    <Link to={`/product/${spotlight.slug}`} className="btn btn-primary btn-lg">
                      Shop This Pair <ArrowRight size={15} />
                    </Link>
                    <Link to={`/shop?category=${spotlight.category?.slug || ''}`} className="btn btn-secondary btn-lg">
                      More {spotlight.category?.name}
                    </Link>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>
      )}

      {/* 5. Editorial Lookbook Stories */}
      {promos.length > 0 && (
        <section className="section-tight">
          <div className="container">
            <div className="promo-grid">
              {promos.slice(0, 2).map((b, idx) => (
                <ScrollReveal key={b.id} delay={idx * 0.08}>
                  <Link to={b.cta_link || '/shop'} className="promo-card promo-card-v2">
                    <img src={b.image} alt={b.title} loading="lazy" />
                    <div className="promo-card-content">
                      {b.eyebrow && (
                        <div className="promo-eyebrow">{b.eyebrow}</div>
                      )}
                      <h3>{b.title}</h3>
                      {b.subtitle && <p>{b.subtitle}</p>}
                      <span className="promo-cta">
                        {b.cta_label || 'Explore'} <ArrowRight size={14} />
                      </span>
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Brand Craft & Promises (unified calm band) */}
      <section className="section">
        <div className="container">
          <ScrollReveal>
            <div className="craft-band">
              <div className="craft-band-copy">
                <div className="section-eyebrow">The Standard</div>
                <h2 className="section-title" style={{ fontSize: 26, marginBottom: 12 }}>
                  Fewer silhouettes. Better materials. Built to stay in rotation.
                </h2>
                <p className="text-muted" style={{ fontSize: 14.5, lineHeight: 1.7 }}>
                  Every pair begins with tactile full-grain uppers, anatomical lasts, and stitched or vulcanized outsoles chosen to age with quiet character.
                </p>
                <Link to="/about" className="section-link" style={{ marginTop: 18 }}>
                  Read our story <ArrowRight size={14} />
                </Link>
              </div>

              <div className="craft-pillars">
                <div className="craft-pillar">
                  <Truck size={18} className="trust-icon" />
                  <div>
                    <div className="trust-title">Complimentary Shipping</div>
                    <div className="trust-desc">Free express delivery above ₹4,999</div>
                  </div>
                </div>
                <div className="craft-pillar">
                  <RefreshCw size={18} className="trust-icon" />
                  <div>
                    <div className="trust-title">30-Day Exchanges</div>
                    <div className="trust-desc">Simple doorstep size swaps</div>
                  </div>
                </div>
                <div className="craft-pillar">
                  <ShieldCheck size={18} className="trust-icon" />
                  <div>
                    <div className="trust-title">Verified Materials</div>
                    <div className="trust-desc">Full-grain leathers & natural soles</div>
                  </div>
                </div>
                <div className="craft-pillar">
                  <Award size={18} className="trust-icon" />
                  <div>
                    <div className="trust-title">1-Year Guarantee</div>
                    <div className="trust-desc">Protection against defects</div>
                  </div>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 7. Quiet Newsletter */}
      <section className="section-tight">
        <div className="container">
          <ScrollReveal>
            <div className="newsletter-v2">
              <div className="section-eyebrow">Private Access</div>
              <h2 className="section-title" style={{ marginBottom: 8 }}>Join the URBANE SOLE list</h2>
              <p className="text-muted" style={{ fontSize: 14, maxWidth: 460, margin: '0 auto 22px' }}>
                Receive early access to small-batch drops, restock alerts, and seasonal archive invitations.
              </p>
              <form className="newsletter-v2-form" onSubmit={handleNewsletter}>
                <input
                  type="email"
                  className="form-input"
                  placeholder="Enter your email address"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Joining...' : 'Subscribe'}
                </button>
              </form>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </PageTransition>
  );
}
