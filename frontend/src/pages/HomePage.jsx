import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, RefreshCw, ShieldCheck, Truck, Award } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import ProductCard from '../components/ProductCard';
import { PageTransition, ScrollReveal } from '../components/MotionPrimitives';

export default function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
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

  return (
    <PageTransition>
      {/* Hero */}
      <section className="hero">
        {hero?.image && (
          <div className="hero-media">
            <motion.img
              src={hero.image}
              alt={hero.title}
              initial={{ scale: 1.05, opacity: 0.85 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        )}
        <div className="hero-scrim" />
        <div className="container">
          <motion.div
            className="hero-content"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="hero-eyebrow">{hero?.eyebrow || 'Autumn / Winter 2026'}</div>
            <h1 className="hero-title">{hero?.title || 'Architectural silhouettes built for daily wear.'}</h1>
            <p className="hero-subtitle">
              {hero?.subtitle || 'Full-grain leathers, sculpted foam midsoles, and understated lines designed to move seamlessly from studio to street.'}
            </p>
            <div className="hero-actions">
              <Link to={hero?.cta_link || '/shop'} className="btn btn-lg hero-btn-light">
                {hero?.cta_label || 'Shop Collection'} <ArrowRight size={16} />
              </Link>
              <Link to="/shop?collection=new" className="btn btn-lg hero-btn-outline">
                New Arrivals
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="trust-strip">
        <div className="container trust-grid">
          <div className="trust-item">
            <Truck size={19} className="trust-icon" />
            <div>
              <div className="trust-title">Complimentary Shipping</div>
              <div className="trust-desc">On all orders above ₹4,999</div>
            </div>
          </div>
          <div className="trust-item">
            <RefreshCw size={19} className="trust-icon" />
            <div>
              <div className="trust-title">30-Day Exchanges</div>
              <div className="trust-desc">Effortless size swaps at home</div>
            </div>
          </div>
          <div className="trust-item">
            <ShieldCheck size={19} className="trust-icon" />
            <div>
              <div className="trust-title">Authentic Craft</div>
              <div className="trust-desc">Verified leathers & durable soles</div>
            </div>
          </div>
          <div className="trust-item">
            <Award size={19} className="trust-icon" />
            <div>
              <div className="trust-title">1-Year Guarantee</div>
              <div className="trust-desc">Covered against manufacturing flaws</div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category */}
      <section className="section">
        <div className="container">
          <ScrollReveal>
            <div className="section-header">
              <div>
                <div className="section-eyebrow">Categories</div>
                <h2 className="section-title">Shop by Silhouette</h2>
              </div>
              <Link to="/shop" className="section-link">
                View all <ArrowRight size={14} />
              </Link>
            </div>
          </ScrollReveal>

          {loading ? (
            <div className="category-grid">
              {[...Array(5)].map((_, i) => <div key={i} className="skeleton" style={{ height: 190 }} />)}
            </div>
          ) : (
            <div className="category-grid">
              {(data?.categories || []).slice(0, 5).map((cat, idx) => (
                <ScrollReveal key={cat.id} delay={idx * 0.04}>
                  <Link to={`/shop?category=${cat.slug}`} className="category-card">
                    <div className="category-card-img">
                      {cat.image ? (
                        <img src={cat.image} alt={cat.name} loading="lazy" />
                      ) : (
                        <div style={{ height: '100%', background: 'var(--surface-muted)' }} />
                      )}
                    </div>
                    <div className="category-card-body">
                      <span className="category-card-name">{cat.name}</span>
                      <span className="category-card-count">{cat.product_count} styles</span>
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* New Arrivals */}
      <section className="section-tight">
        <div className="container">
          <ScrollReveal>
            <div className="section-header">
              <div>
                <div className="section-eyebrow">Just Landed</div>
                <h2 className="section-title">New Arrivals</h2>
              </div>
              <Link to="/shop?collection=new" className="section-link">
                Explore new <ArrowRight size={14} />
              </Link>
            </div>
          </ScrollReveal>

          {loading ? (
            <div className="product-grid">
              {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 320 }} />)}
            </div>
          ) : (
            <div className="product-grid">
              {(data?.new_arrivals || []).map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </section>

      {/* Editorial Promo Banners */}
      {promos.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="promo-grid">
              {promos.slice(0, 2).map((b, idx) => (
                <ScrollReveal key={b.id} delay={idx * 0.08}>
                  <Link to={b.cta_link || '/shop'} className="promo-card">
                    <img src={b.image} alt={b.title} loading="lazy" />
                    <div className="promo-card-content">
                      {b.eyebrow && (
                        <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 6, opacity: 0.85 }}>
                          {b.eyebrow}
                        </div>
                      )}
                      <h3>{b.title}</h3>
                      {b.subtitle && <p>{b.subtitle}</p>}
                      <span className="btn btn-sm hero-btn-light">{b.cta_label || 'Explore'}</span>
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Best Sellers */}
      <section className="section-tight">
        <div className="container">
          <ScrollReveal>
            <div className="section-header">
              <div>
                <div className="section-eyebrow">Most Loved</div>
                <h2 className="section-title">Best Sellers</h2>
              </div>
              <Link to="/shop?collection=bestseller" className="section-link">
                Shop best sellers <ArrowRight size={14} />
              </Link>
            </div>
          </ScrollReveal>

          <div className="product-grid">
            {(data?.best_sellers || []).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      {/* Brand Introduction */}
      <section className="section brand-intro" style={{ marginTop: 40 }}>
        <div className="container brand-intro-grid">
          <ScrollReveal>
            <div className="section-eyebrow">Our Craft</div>
            <h2 className="section-title" style={{ fontSize: 28, marginBottom: 14 }}>
              Fewer silhouettes. Better materials. Built to stay in rotation.
            </h2>
            <p className="text-muted" style={{ fontSize: 14.5, lineHeight: 1.7, maxWidth: 520 }}>
              Every pair at URBANE SOLE starts with tactile natural uppers, balanced anatomical lasts, and stitched or vulcanized outsoles chosen to age with character. No loud branding—just disciplined proportion and all-day comfort.
            </p>
            <div style={{ marginTop: 22 }}>
              <Link to="/about" className="btn btn-secondary">
                Read Our Story <ArrowRight size={15} />
              </Link>
            </div>
            <div className="brand-stats">
              <div>
                <div className="brand-stat-num">100%</div>
                <div className="text-caption">Footwear focused</div>
              </div>
              <div>
                <div className="brand-stat-num">30 Days</div>
                <div className="text-caption">Easy exchanges</div>
              </div>
              <div>
                <div className="brand-stat-num">4.8 / 5</div>
                <div className="text-caption">Customer rating</div>
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {(data?.featured || []).slice(0, 2).map((p) => (
                <Link key={p.id} to={`/product/${p.slug}`} style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--surface-muted)', aspectRatio: '1/1' }}>
                  {p.primary_image && <img src={p.primary_image} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                </Link>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Trending Footwear */}
      {(data?.trending || []).length > 0 && (
        <section className="section">
          <div className="container">
            <ScrollReveal>
              <div className="section-header">
                <div>
                  <div className="section-eyebrow">In Rotation</div>
                  <h2 className="section-title">Trending Footwear</h2>
                </div>
                <Link to="/shop?collection=trending" className="section-link">
                  See all trending <ArrowRight size={14} />
                </Link>
              </div>
            </ScrollReveal>
            <div className="product-grid">
              {data.trending.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}

      {/* Newsletter */}
      <section className="section-tight">
        <div className="container">
          <ScrollReveal>
            <div className="newsletter-box">
              <div style={{ maxWidth: 460 }}>
                <div className="section-eyebrow">Private Access</div>
                <h2 className="section-title" style={{ marginBottom: 6 }}>Join the URBANE SOLE list</h2>
                <p className="text-muted" style={{ fontSize: 13.5 }}>
                  Early access to small-batch drops, restock alerts, and seasonal archival pricing.
                </p>
              </div>
              <form className="newsletter-form" onSubmit={handleNewsletter}>
                <input
                  type="email"
                  className="form-input"
                  placeholder="Enter your email address"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Subscribing...' : 'Subscribe'}
                </button>
              </form>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </PageTransition>
  );
}
