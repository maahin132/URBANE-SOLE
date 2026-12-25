import React from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { formatPrice } from '../utils/format';
import { PageTransition } from '../components/MotionPrimitives';

export default function CartPage() {
  const { cart, updateCartItem, removeCartItem } = useCart();
  const { showToast } = useToast();

  const handleUpdate = async (itemId, payload) => {
    try {
      await updateCartItem(itemId, payload);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleRemove = async (itemId) => {
    try {
      await removeCartItem(itemId);
      showToast('Removed from bag');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <PageTransition>
      <div className="page-header">
        <div className="container">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Shopping Bag</span>
          </div>
          <h1 className="page-title">Shopping Bag ({cart.item_count})</h1>
        </div>
      </div>

      <div className="container">
        {cart.items.length === 0 ? (
          <div className="empty-state">
            <ShoppingBag size={36} style={{ margin: '0 auto 14px', opacity: 0.4 }} />
            <h3>Your bag is empty</h3>
            <p style={{ fontSize: 14, marginBottom: 20 }}>Add a pair of sneakers, boots, or loafers to get started.</p>
            <Link to="/shop" className="btn btn-primary">Explore Footwear</Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="card">
              {cart.items.map((item) => (
                <div key={item.id} className="cart-item-row">
                  <Link to={`/product/${item.product_slug}`}>
                    <img src={item.image || ''} alt={item.product_name} className="cart-item-img" />
                  </Link>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                      <div>
                        <div className="product-card-brand">{item.brand_name}</div>
                        <Link to={`/product/${item.product_slug}`} style={{ fontWeight: 600, fontSize: 15 }}>
                          {item.product_name}
                        </Link>
                        <div className="text-caption" style={{ marginTop: 2 }}>Color: {item.variant.color_name}</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 600 }}>{formatPrice(item.line_total)}</div>
                        {Number(item.discount_percent) > 0 && (
                          <div className="price-old">{formatPrice(Number(item.original_price) * item.quantity)}</div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginTop: 14 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <select
                          className="form-select"
                          style={{ width: 112, height: 34, fontSize: 13 }}
                          value={item.variant.id}
                          onChange={(e) => handleUpdate(item.id, { variant_id: Number(e.target.value) })}
                          aria-label="Change shoe size"
                        >
                          {item.available_variants.map((av) => (
                            <option key={av.id} value={av.id} disabled={av.stock < 1 && av.id !== item.variant.id}>
                              {av.size_label}{av.stock < 1 ? ' (Out)' : ''}
                            </option>
                          ))}
                        </select>

                        <div className="qty-control">
                          <button type="button" onClick={() => handleUpdate(item.id, { quantity: item.quantity - 1 })} aria-label="Decrease">
                            <Minus size={13} />
                          </button>
                          <span>{item.quantity}</span>
                          <button type="button" onClick={() => handleUpdate(item.id, { quantity: item.quantity + 1 })} aria-label="Increase">
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => handleRemove(item.id)}
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="card">
              <h2 style={{ fontSize: 17, marginBottom: 14 }}>Order Summary</h2>
              <div className="summary-row">
                <span className="text-muted">MRP Subtotal</span>
                <span>{formatPrice(cart.original_subtotal)}</span>
              </div>
              {Number(cart.product_discount) > 0 && (
                <div className="summary-row" style={{ color: 'var(--success)' }}>
                  <span>Product Discount</span>
                  <span>-{formatPrice(cart.product_discount)}</span>
                </div>
              )}
              <div className="summary-row">
                <span className="text-muted">Subtotal</span>
                <span>{formatPrice(cart.subtotal)}</span>
              </div>
              <div className="summary-row">
                <span className="text-muted">Shipping</span>
                <span>{Number(cart.shipping_fee) === 0 ? 'Free' : formatPrice(cart.shipping_fee)}</span>
              </div>
              <div className="summary-row summary-total">
                <span>Total</span>
                <span>{formatPrice(cart.total)}</span>
              </div>
              {Number(cart.shipping_fee) > 0 && (
                <p className="text-caption" style={{ marginTop: 10 }}>
                  Add {formatPrice(cart.free_shipping_threshold - Number(cart.subtotal))} more for free shipping.
                </p>
              )}
              <Link to="/checkout" className="btn btn-primary btn-block btn-lg" style={{ marginTop: 18 }}>
                Proceed to Checkout
              </Link>
              <Link to="/shop" className="btn btn-ghost btn-block" style={{ marginTop: 8 }}>
                Continue Shopping
              </Link>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
