import React from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { formatPrice } from '../utils/format';

export default function CartDrawer() {
  const { cart, drawerOpen, setDrawerOpen, updateCartItem, removeCartItem } = useCart();
  const { showToast } = useToast();

  const handleQty = async (itemId, nextQty) => {
    try {
      await updateCartItem(itemId, { quantity: nextQty });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleRemove = async (itemId) => {
    try {
      await removeCartItem(itemId);
      showToast('Item removed from bag');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <AnimatePresence>
      {drawerOpen && (
        <>
          <motion.div
            className="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
          />
          <motion.aside
            className="cart-drawer"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Shopping bag"
          >
            <div className="cart-drawer-header">
              <h3 style={{ fontSize: 16 }}>Your Bag ({cart.item_count})</h3>
              <button type="button" className="icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Close bag">
                <X size={18} />
              </button>
            </div>

            <div className="cart-drawer-body">
              {cart.items.length === 0 ? (
                <div className="empty-state" style={{ padding: '56px 12px' }}>
                  <ShoppingBag size={30} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
                  <h3>Your bag is empty</h3>
                  <p style={{ fontSize: 13.5, marginBottom: 18 }}>Explore our latest footwear silhouettes.</p>
                  <Link to="/shop" className="btn btn-primary btn-sm" onClick={() => setDrawerOpen(false)}>
                    Shop Footwear
                  </Link>
                </div>
              ) : (
                cart.items.map((item) => (
                  <div key={item.id} className="cart-item-row">
                    <Link to={`/product/${item.product_slug}`} onClick={() => setDrawerOpen(false)}>
                      <img src={item.image || ''} alt={item.product_name} className="cart-item-img" />
                    </Link>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <Link
                          to={`/product/${item.product_slug}`}
                          onClick={() => setDrawerOpen(false)}
                          style={{ fontWeight: 500, fontSize: 14, lineHeight: 1.3 }}
                        >
                          {item.product_name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleRemove(item.id)}
                          aria-label="Remove item"
                          style={{ background: 'none', border: 'none', color: 'var(--ink-muted)', padding: 2 }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="text-caption" style={{ marginTop: 3 }}>
                        {item.variant.color_name} · {item.variant.size.label}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                        <div className="qty-control">
                          <button type="button" onClick={() => handleQty(item.id, item.quantity - 1)} aria-label="Decrease">
                            <Minus size={12} />
                          </button>
                          <span>{item.quantity}</span>
                          <button type="button" onClick={() => handleQty(item.id, item.quantity + 1)} aria-label="Increase">
                            <Plus size={12} />
                          </button>
                        </div>
                        <span style={{ fontWeight: 600, fontSize: 13.5 }}>{formatPrice(item.line_total)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.items.length > 0 && (
              <div className="cart-drawer-footer">
                <div className="summary-row">
                  <span className="text-muted">Subtotal</span>
                  <span>{formatPrice(cart.subtotal)}</span>
                </div>
                <div className="summary-row">
                  <span className="text-muted">Shipping</span>
                  <span>{Number(cart.shipping_fee) === 0 ? 'Free' : formatPrice(cart.shipping_fee)}</span>
                </div>
                <div className="summary-row summary-total" style={{ marginBottom: 14 }}>
                  <span>Total</span>
                  <span>{formatPrice(cart.total)}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <Link to="/cart" className="btn btn-secondary" onClick={() => setDrawerOpen(false)}>
                    View Bag
                  </Link>
                  <Link to="/checkout" className="btn btn-primary" onClick={() => setDrawerOpen(false)}>
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
