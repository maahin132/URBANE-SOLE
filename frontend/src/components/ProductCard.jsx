import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../utils/format';

export default function ProductCard({ product }) {
  const { user } = useAuth();
  const { wishlistIds, toggleWishlist } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const isWishlisted = wishlistIds.includes(product.id);
  const hasDiscount = Number(product.discount_percent) > 0;

  const handleWish = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      showToast('Sign in to save shoes to your wishlist.');
      navigate('/login');
      return;
    }
    try {
      const added = await toggleWishlist(product.id);
      showToast(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch {
      showToast('Could not update wishlist', 'error');
    }
  };

  return (
    <motion.article
      className="product-card"
      whileHover={{ y: -3 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link to={`/product/${product.slug}`} className="product-card-media">
        <div className="product-card-badges">
          {hasDiscount && (
            <span className="badge badge-sale">-{Math.round(Number(product.discount_percent))}%</span>
          )}
          {product.is_new_arrival && !hasDiscount && (
            <span className="badge badge-dark">New</span>
          )}
          {product.total_stock === 0 && (
            <span className="badge badge-muted">Sold Out</span>
          )}
        </div>

        <button
          type="button"
          className="product-card-wish"
          onClick={handleWish}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart size={15} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>

        {product.primary_image ? (
          <img src={product.primary_image} alt={product.name} loading="lazy" />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink-muted)', fontSize: 12 }}>
            No image
          </div>
        )}
      </Link>

      <Link to={`/product/${product.slug}`}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span className="product-card-brand">{product.brand?.name}</span>
          {product.category?.name && (
            <span className="text-caption" style={{ fontSize: 11 }}>{product.category.name}</span>
          )}
        </div>
        <h3 className="product-card-title">{product.name}</h3>
      </Link>

      <div className="product-card-meta">
        <div className="price-row">
          <span className="price-current">{formatPrice(product.sale_price)}</span>
          {hasDiscount && <span className="price-old">{formatPrice(product.price)}</span>}
        </div>
        {product.colors?.length > 0 && (
          <div className="swatch-row" aria-label="Available colors">
            {product.colors.slice(0, 4).map((c) => (
              <span key={c.name} className="swatch-dot" style={{ backgroundColor: c.hex }} title={c.name} />
            ))}
          </div>
        )}
      </div>
    </motion.article>
  );
}
