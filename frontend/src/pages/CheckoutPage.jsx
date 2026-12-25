import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../utils/format';
import { PageTransition } from '../components/MotionPrimitives';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, fetchCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    shipping_name: user?.full_name || '',
    shipping_email: user?.email || '',
    shipping_phone: user?.phone || '',
    shipping_address1: '',
    shipping_address2: '',
    shipping_city: '',
    shipping_state: '',
    shipping_postal_code: '',
    shipping_country: 'India',
    payment_method: 'upi',
    notes: '',
  });

  useEffect(() => {
    if (!user) return;
    api.get('/auth/addresses/').then((res) => {
      setAddresses(res.data);
      const def = res.data.find((a) => a.is_default) || res.data[0];
      if (def) {
        setForm((prev) => ({
          ...prev,
          shipping_name: def.full_name,
          shipping_phone: def.phone,
          shipping_address1: def.address_line1,
          shipping_address2: def.address_line2,
          shipping_city: def.city,
          shipping_state: def.state,
          shipping_postal_code: def.postal_code,
          shipping_country: def.country,
        }));
      }
    }).catch(() => {});
  }, [user]);

  const applySavedAddress = (addr) => {
    setForm((prev) => ({
      ...prev,
      shipping_name: addr.full_name,
      shipping_phone: addr.phone,
      shipping_address1: addr.address_line1,
      shipping_address2: addr.address_line2,
      shipping_city: addr.city,
      shipping_state: addr.state,
      shipping_postal_code: addr.postal_code,
      shipping_country: addr.country,
    }));
  };

  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!couponInput.trim()) return;
    try {
      const res = await api.post('/orders/validate-coupon/', { code: couponInput.trim() });
      setAppliedCoupon(res.data);
      showToast(`Coupon ${res.data.code} applied`);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(extractErrorMessage(err));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        coupon_code: appliedCoupon?.code || '',
      };
      const res = await api.post('/orders/checkout/', payload);
      await fetchCart();
      showToast(`Order ${res.data.order_number} placed!`);
      navigate(`/account?tab=orders&order=${res.data.order_number}`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="container empty-state">
        <h3>Your bag is empty</h3>
        <Link to="/shop" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>Browse Shoes</Link>
      </div>
    );
  }

  const displaySubtotal = appliedCoupon ? appliedCoupon.subtotal : cart.subtotal;
  const displayDiscount = appliedCoupon ? appliedCoupon.discount_amount : '0.00';
  const displayShipping = appliedCoupon ? appliedCoupon.shipping_fee : cart.shipping_fee;
  const displayTotal = appliedCoupon ? appliedCoupon.total_amount : cart.total;

  return (
    <PageTransition>
      <div className="page-header">
        <div className="container">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/cart">Bag</Link>
            <span>/</span>
            <span>Checkout</span>
          </div>
          <h1 className="page-title">Checkout</h1>
        </div>
      </div>

      <form className="container cart-layout" onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {error && <div className="alert alert-error">{error}</div>}

          {addresses.length > 0 && (
            <div className="card">
              <h2 style={{ fontSize: 16, marginBottom: 12 }}>Saved Addresses</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
                {addresses.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className="card"
                    style={{ padding: 12, textAlign: 'left', cursor: 'pointer', background: 'var(--bg)' }}
                    onClick={() => applySavedAddress(a)}
                  >
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{a.full_name} ({a.label})</div>
                    <div className="text-caption">{a.address_line1}, {a.city} — {a.postal_code}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: 16 }}>Shipping Information</h2>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input className="form-input" required value={form.shipping_name} onChange={(e) => setForm({ ...form, shipping_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" required value={form.shipping_email} onChange={(e) => setForm({ ...form, shipping_email: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" required value={form.shipping_phone} onChange={(e) => setForm({ ...form, shipping_phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Country</label>
                <input className="form-input" required value={form.shipping_country} onChange={(e) => setForm({ ...form, shipping_country: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Address Line 1</label>
              <input className="form-input" required value={form.shipping_address1} onChange={(e) => setForm({ ...form, shipping_address1: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Address Line 2 (Optional)</label>
              <input className="form-input" value={form.shipping_address2} onChange={(e) => setForm({ ...form, shipping_address2: e.target.value })} />
            </div>
            <div className="form-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <div className="form-group">
                <label className="form-label">City</label>
                <input className="form-input" required value={form.shipping_city} onChange={(e) => setForm({ ...form, shipping_city: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <input className="form-input" required value={form.shipping_state} onChange={(e) => setForm({ ...form, shipping_state: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Postal Code</label>
                <input className="form-input" required value={form.shipping_postal_code} onChange={(e) => setForm({ ...form, shipping_postal_code: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Delivery Notes (Optional)</label>
              <input className="form-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Gate code or preferred delivery window" />
            </div>
          </div>

          <div className="card">
            <h2 style={{ fontSize: 16, marginBottom: 12 }}>Payment Method</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {[
                { id: 'upi', label: 'UPI', desc: 'Instant verification' },
                { id: 'card', label: 'Card', desc: 'Credit / Debit card' },
                { id: 'cod', label: 'Cash on Delivery', desc: 'Pay upon arrival' },
              ].map((m) => (
                <label
                  key={m.id}
                  style={{
                    border: `1px solid ${form.payment_method === m.id ? 'var(--ink)' : 'var(--border-strong)'}`,
                    borderRadius: 'var(--radius-sm)',
                    padding: 13,
                    cursor: 'pointer',
                    background: form.payment_method === m.id ? 'var(--surface-muted)' : 'var(--surface)',
                  }}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={form.payment_method === m.id}
                    onChange={() => setForm({ ...form, payment_method: m.id })}
                    style={{ marginRight: 7 }}
                  />
                  <strong style={{ fontSize: 13.5 }}>{m.label}</strong>
                  <div className="text-caption" style={{ marginTop: 2 }}>{m.desc}</div>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <h2 style={{ fontSize: 17, marginBottom: 14 }}>Order Summary</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16, maxHeight: 280, overflowY: 'auto' }}>
            {cart.items.map((item) => (
              <div key={item.id} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <img src={item.image || ''} alt={item.product_name} style={{ width: 52, height: 52, borderRadius: 4, objectFit: 'cover', border: '1px solid var(--border)' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500 }}>{item.product_name}</div>
                  <div className="text-caption">{item.variant.color_name} · {item.variant.size.label} × {item.quantity}</div>
                </div>
                <span style={{ fontSize: 13.5, fontWeight: 600 }}>{formatPrice(item.line_total)}</span>
              </div>
            ))}
          </div>

          {/* Coupon */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
            <input
              className="form-input"
              style={{ height: 38, fontSize: 13 }}
              placeholder="Coupon code (e.g. WELCOME10)"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            />
            <button type="button" className="btn btn-secondary btn-sm" style={{ height: 38 }} onClick={handleApplyCoupon}>
              Apply
            </button>
          </div>
          {couponError && <div className="form-error" style={{ marginBottom: 8 }}>{couponError}</div>}
          {appliedCoupon && (
            <div style={{ fontSize: 12.5, color: 'var(--success)', marginBottom: 10 }}>
              Applied <strong>{appliedCoupon.code}</strong> (−{formatPrice(appliedCoupon.discount_amount)})
            </div>
          )}

          <div className="summary-row">
            <span className="text-muted">Subtotal</span>
            <span>{formatPrice(displaySubtotal)}</span>
          </div>
          {Number(displayDiscount) > 0 && (
            <div className="summary-row" style={{ color: 'var(--success)' }}>
              <span>Coupon Discount</span>
              <span>−{formatPrice(displayDiscount)}</span>
            </div>
          )}
          <div className="summary-row">
            <span className="text-muted">Shipping</span>
            <span>{Number(displayShipping) === 0 ? 'Free' : formatPrice(displayShipping)}</span>
          </div>
          <div className="summary-row summary-total">
            <span>Total Payable</span>
            <span>{formatPrice(displayTotal)}</span>
          </div>
          <p className="text-caption" style={{ marginTop: 8 }}>
            Final prices, discounts, and shipping are verified on the server upon order placement.
          </p>

          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting} style={{ marginTop: 18 }}>
            {submitting ? 'Placing Order...' : `Place Order · ${formatPrice(displayTotal)}`}
          </button>
        </div>
      </form>
    </PageTransition>
  );
}
