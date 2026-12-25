import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, useSpring, useMotionValueEvent } from 'framer-motion';
import { ArrowRight, Award, RefreshCw, ShieldCheck, Truck } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import ProductCard from '../components/ProductCard';
import { PageTransition } from '../components/MotionPrimitives';

const HERO_VIDEO = '/videos/hero.mp4';
const HERO_POSTER = '/videos/hero-poster.jpg';

const TABS = [
  { id: 'new_arrivals', label: 'New Arrivals', link: '/shop?collection=new' },
  { id: 'best_sellers', label: 'Best Sellers', link: '/shop?collection=bestseller' },
  { id: 'trending', label: 'Trending', link: '/shop?collection=trending' },
];

const PROMISES = [
  [Truck, 'Free shipping', 'On orders above ₹4,999'],
  [RefreshCw, '30-day exchanges', 'Swapped at your doorstep'],
  [ShieldCheck, 'Authentic leather', 'Made in small batches'],
  [Award, '1-year warranty', 'Covered for a full year'],
];

function ScrollHero({ hero }) {
  const wrap = useRef(null);
  const video = useRef(null);
  const [videoOk, setVideoOk] = useState(true);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.3 });

  useMotionValueEvent(smooth, 'change', (p) => {
    const v = video.current;
    if (reduce || !v || !v.duration || v.seeking) return;
    v.currentTime = Math.min(Math.max(p, 0), 0.999) * v.duration;
  });

  const scale = useTransform(smooth, [0, 1], reduce ? [1, 1] : [1.15, 1]);
  const o1 = useTransform(smooth, [0, 0.22, 0.3], [1, 1, 0]);
  const o2 = useTransform(smooth, [0.34, 0.42, 0.58, 0.66], [0, 1, 1, 0]);
  const o3 = useTransform(smooth, [0.72, 0.82], [0, 1]);
  const y1 = useTransform(smooth, [0, 0.3], [0, -60]);
  const events3 = useTransform(o3, (o) => (o > 0.5 ? 'auto' : 'none'));

  return (
    <section ref={wrap} className="us-hero">
      <div className="us-stage">
        {videoOk ? (
          <video
            ref={video}
            className="us-media"
            src={hero?.video || HERO_VIDEO}
            poster={hero?.video ? hero?.image : HERO_POSTER}
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            onError={() => setVideoOk(false)}
          />
        ) : (
          hero?.image && <motion.img className="us-media" src={hero.image} alt="" style={{ scale }} />
        )}
        <div className="us-shade" />

        <motion.div className="us-copy" style={{ opacity: o1, y: y1 }}>
          <h1>{hero?.title || 'Built for the way you actually move.'}</h1>
          <p>{hero?.subtitle || 'Leather sneakers, suede runners and boots made for daily wear.'}</p>
        </motion.div>

        <motion.div className="us-copy us-right" style={{ opacity: o2 }}>
          <h2>Leather that ages with you.</h2>
          <p>Small batches, finished by hand, softer with every wear.</p>
        </motion.div>

        <motion.div className="us-copy us-center" style={{ opacity: o3, pointerEvents: events3 }}>
          <h2>Find your pair.</h2>
          <div className="us-actions">
            <Link to="/shop" className="us-btn">Shop the collection</Link>
            <Link to="/about" className="us-btn us-ghost">Read our story</Link>
          </div>
        </motion.div>

        <motion.div className="us-progress" style={{ scaleX: smooth }} />
      </div>
    </section>
  );
}

export default function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('new_arrivals');
  const { showToast } = useToast();

  useEffect(() => {
    api.get('/home/')
      .then((res) => setData(res.data))
      .catch(() => showToast('Unable to load store catalog right now.', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const hero = data?.hero_banners?.[0];
  const promos = data?.promo_banners || [];
  const categories = data?.categories || [];
  const activeMeta = TABS.find((t) => t.id === activeTab) || TABS[0];
  const products = (data?.[activeTab] || []).slice(0, 4);

  return (
    <PageTransition>
      <style>{css}</style>
      <ScrollHero hero={hero} />

      {/* Categories */}
      <section className="us-block">
        <div className="container">
          <h2 className="us-title">Shop by style</h2>
          <div className="us-cats">
            {categories.map((c) => (
              <Link key={c.id} to={`/shop?category=${c.slug}`} className="us-cat">
                {c.image && <img src={c.image} alt="" loading="lazy" />}
                <span>
                  <strong>{c.name}</strong>
                  {c.product_count} {c.product_count === 1 ? 'style' : 'styles'}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="us-block">
        <div className="container">
          <div className="us-head">
            <h2 className="us-title">Selected footwear</h2>
            <div className="us-tabs" role="tablist">
              {TABS.map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={activeTab === t.id} onClick={() => setActiveTab(t.id)}>
                  {activeTab === t.id && <motion.i layoutId="us-pill" />}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="product-grid home-row-4">
              {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 320 }} />)}
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div key={activeTab} className="product-grid home-row-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {products.map((p) => <ProductCard key={p.id} product={p} />)}
              </motion.div>
            </AnimatePresence>
          )}

          <div className="us-more">
            <Link to={activeMeta.link} className="us-btn us-dark">View all {activeMeta.label.toLowerCase()}</Link>
          </div>
        </div>
      </section>

      {/* Collections */}
      {promos.length > 0 && (
        <section className="us-promos">
          {promos.slice(0, 2).map((b) => (
            <Link key={b.id} to={b.cta_link || '/shop'} className="us-promo">
              <img src={b.image} alt="" loading="lazy" />
              <div>
                <h3>{b.title}</h3>
                {b.subtitle && <p>{b.subtitle}</p>}
                <span>{b.cta_label || 'Explore'} <ArrowRight size={15} /></span>
              </div>
            </Link>
          ))}
        </section>
      )}

      {/* Promises */}
      <section className="us-promises">
        <div className="container">
          {PROMISES.map(([Icon, title, desc]) => (
            <div key={title}>
              <Icon size={20} />
              <span><strong>{title}</strong>{desc}</span>
            </div>
          ))}
        </div>
      </section>
    </PageTransition>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700&display=swap');

.us-hero { height: 350vh; background: #17100d; }
.us-stage { position: sticky; top: 0; height: 100vh; overflow: hidden; }
.us-media { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.us-shade { position: absolute; inset: 0; background: linear-gradient(0deg, rgba(23,16,13,.85), rgba(23,16,13,.15) 60%); }
.us-copy { position: absolute; left: 6vw; bottom: 12vh; max-width: min(720px, 88vw); color: #f3eee7; }
.us-copy h1, .us-copy h2, .us-title, .us-promo h3 { font-family: 'Bricolage Grotesque', sans-serif; letter-spacing: -.03em; }
.us-copy h1, .us-copy h2 { color: inherit; font-size: clamp(2.6rem, 7vw, 6.2rem); line-height: .98; margin: 0 0 18px; }
.us-copy p { font-size: 1.1rem; max-width: 42ch; opacity: .85; }
.us-right { left: auto; right: 6vw; bottom: 30vh; max-width: min(520px, 88vw); }
.us-right h2 { font-size: clamp(2.2rem, 4.5vw, 4rem); }
.us-center { left: 0; right: 0; max-width: none; text-align: center; bottom: 16vh; }
.us-actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
.us-btn { display: inline-block; padding: 15px 28px; border-radius: 999px; background: #f3eee7; color: #17100d; font-weight: 600; text-decoration: none; border: 1px solid #f3eee7; }
.us-ghost { background: transparent; color: #f3eee7; }
.us-dark { background: #17100d; color: #f3eee7; border-color: #17100d; }
.us-progress { position: absolute; left: 0; bottom: 0; width: 100%; height: 4px; background: #c67a3d; transform-origin: left; }

.us-block { padding: 88px 0 0; }
.us-title { font-size: clamp(2rem, 4vw, 3.2rem); margin: 0 0 28px; }
.us-cats { display: flex; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 10px; }
.us-cat { flex: 1 0 220px; height: 300px; position: relative; overflow: hidden; border-radius: 18px; background: #3a2a22; color: #fff; scroll-snap-align: start; }
.us-cat img, .us-promo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform .6s; }
.us-cat:hover img, .us-promo:hover img { transform: scale(1.06); }
.us-cat span { position: absolute; inset: auto 0 0; padding: 48px 18px 16px; background: linear-gradient(transparent, rgba(0,0,0,.75)); }
.us-cat strong, .us-promises strong { display: block; font-size: 1.1rem; }
.us-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; margin-bottom: 28px; }
.us-head .us-title { margin: 0; }
.us-tabs { display: flex; flex-wrap: wrap; gap: 4px; }
.us-tabs button { position: relative; border: 0; background: none; padding: 10px 18px; cursor: pointer; color: inherit; font-weight: 600; }
.us-tabs i { position: absolute; inset: 0; border-radius: 999px; background: #17100d; }
.us-tabs span { position: relative; }
.us-tabs [aria-selected='true'] { color: #f3eee7; }
.us-more { text-align: center; margin-top: 36px; }

.us-promos { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(420px, 100%), 1fr)); margin-top: 96px; }
.us-promo { position: relative; min-height: 70vh; overflow: hidden; display: flex; align-items: flex-end; color: #fff; background: #17100d; }
.us-promo div { position: relative; width: 100%; padding: 80px 6% 40px; background: linear-gradient(transparent, rgba(0,0,0,.8)); }
.us-promo h3 { color: #fff; font-size: 2.4rem; margin: 0 0 8px; }
.us-promises { background: #17100d; color: #f3eee7; padding: 44px 0; }
.us-promises .container { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 24px; }
.us-promises .container > div { display: flex; gap: 14px; }
`;
