import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Heart, Lock, LogOut, MapPin, Package, Trash2, User } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPrice, statusBadgeClass } from '../utils/format';
import ProductCard from '../components/ProductCard';
import { PageTransition } from '../components/MotionPrimitives';

const TRACK_STEPS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export default function AccountPage() {
  const { user, updateProfile, logout } = useAuth();
  const { fetchWishlist } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'profile';

  const [profileForm, setProfileForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    phone: user?.phone || '',
    preferred_size: user?.profile?.preferred_size || '',
    newsletter_opt_in: Boolean(user?.profile?.newsletter_opt_in),
  });
  const [addresses, setAddresses] = useState([]);
  const [addressForm, setAddressForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    label: 'home',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India',
    is_default: false,
  });
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [returnReason, setReturnReason] = useState('');
  const [wishlist, setWishlist] = useState([]);
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', new_password_confirm: '' });

  useEffect(() => {
    if (tab === 'addresses') {
      api.get('/auth/addresses/').then((r) => setAddresses(r.data)).catch(() => {});
    } else if (tab === 'orders') {
      api.get('/orders/').then((r) => {
        setOrders(r.data);
        const target = searchParams.get('order');
        if (target) {
          const found = r.data.find((o) => o.order_number === target);
          if (found) setSelectedOrder(found);
        }
      }).catch(() => {});
    } else if (tab === 'wishlist') {
      api.get('/cart/wishlist/').then((r) => setWishlist(r.data)).catch(() => {});
    }
  }, [tab, searchParams]);

  const setTab = (next) => setSearchParams({ tab: next });

  const handleProfileSave = async (e) => {
    e.preventDefault();
    try {
      await updateProfile(profileForm);
      showToast('Profile updated');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/auth/addresses/', addressForm);
      setAddresses((prev) => [res.data, ...prev]);
      setAddressForm({ ...addressForm, address_line1: '', address_line2: '', city: '', state: '', postal_code: '', is_default: false });
      showToast('Address saved');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteAddress = async (id) => {
    await api.delete(`/auth/addresses/${id}/`);
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    showToast('Address removed');
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/change-password/', pwForm);
      setPwForm({ current_password: '', new_password: '', new_password_confirm: '' });
      showToast('Password updated successfully');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleRequestReturn = async (orderNumber) => {
    if (!returnReason.trim()) return;
    try {
      const res = await api.post(`/orders/${orderNumber}/return/`, { reason: returnReason });
      setSelectedOrder(res.data);
      setOrders((prev) => prev.map((o) => (o.order_number === orderNumber ? res.data : o)));
      setReturnReason('');
      showToast('Return request submitted');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <PageTransition>
      <div className="page-header">
        <div className="container">
          <div className="breadcrumbs"><Link to="/">Home</Link><span>/</span><span>My Account</span></div>
          <h1 className="page-title">Welcome, {user?.first_name || user?.username}</h1>
          <p className="text-muted" style={{ fontSize: 13.5 }}>{user?.email}</p>
        </div>
      </div>

      <div className="container account-layout">
        <nav className="account-nav" aria-label="Account sections">
          <button type="button" className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')}>
            <User size={16} /> Profile
          </button>
          <button type="button" className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>
            <Package size={16} /> Orders
          </button>
          <button type="button" className={tab === 'addresses' ? 'active' : ''} onClick={() => setTab('addresses')}>
            <MapPin size={16} /> Addresses
          </button>
          <button type="button" className={tab === 'wishlist' ? 'active' : ''} onClick={() => setTab('wishlist')}>
            <Heart size={16} /> Wishlist
          </button>
          <button type="button" className={tab === 'password' ? 'active' : ''} onClick={() => setTab('password')}>
            <Lock size={16} /> Password
          </button>
          <button type="button" onClick={handleLogout} style={{ color: 'var(--danger)' }}>
            <LogOut size={16} /> Sign Out
          </button>
        </nav>

        <div>
          {tab === 'profile' && (
            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 18 }}>Profile Details</h2>
              <form onSubmit={handleProfileSave} style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 520 }}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input className="form-input" value={profileForm.first_name} onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input className="form-input" value={profileForm.last_name} onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Preferred Shoe Size</label>
                    <input className="form-input" placeholder="e.g. UK 8" value={profileForm.preferred_size} onChange={(e) => setProfileForm({ ...profileForm, preferred_size: e.target.value })} />
                  </div>
                </div>
                <label className="filter-option">
                  <input
                    type="checkbox"
                    checked={profileForm.newsletter_opt_in}
                    onChange={(e) => setProfileForm({ ...profileForm, newsletter_opt_in: e.target.checked })}
                  />
                  <span>Receive new launch updates and early access offers</span>
                </label>
                <div>
                  <button type="submit" className="btn btn-primary">Save Changes</button>
                </div>
              </form>
            </div>
          )}

          {tab === 'orders' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {selectedOrder ? (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <button type="button" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0, marginBottom: 4 }} onClick={() => setSelectedOrder(null)}>
                        ← Back to orders
                      </button>
                      <h2 style={{ fontSize: 19 }}>Order {selectedOrder.order_number}</h2>
                      <div className="text-caption">Placed on {formatDate(selectedOrder.created_at)} · Tracking: {selectedOrder.tracking_number || 'Pending'}</div>
                    </div>
                    <span className={`badge ${statusBadgeClass(selectedOrder.status)}`}>{selectedOrder.status}</span>
                  </div>

                  {selectedOrder.status !== 'cancelled' && (
                    <div className="timeline">
                      {TRACK_STEPS.map((step, idx) => {
                        const currentIdx = TRACK_STEPS.indexOf(selectedOrder.status);
                        const done = idx <= currentIdx;
                        return (
                          <div key={step} className={`timeline-step ${done ? 'done' : ''}`}>
                            <div className="timeline-dot">{done && <Check size={12} />}</div>
                            <span style={{ textTransform: 'capitalize' }}>{step}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="table-wrap" style={{ marginTop: 18 }}>
                    <table className="data-table">
                      <thead>
                        <tr><th>Item</th><th>Size</th><th>Qty</th><th>Price</th></tr>
                      </thead>
                      <tbody>
                        {selectedOrder.items.map((item) => (
                          <tr key={item.id}>
                            <td><strong>{item.product_name}</strong><div className="text-caption">{item.brand_name} · {item.color_name}</div></td>
                            <td>{item.size_label}</td>
                            <td>{item.quantity}</td>
                            <td>{formatPrice(item.line_total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                    <div>
                      <div className="form-label" style={{ marginBottom: 4 }}>Shipping Address</div>
                      <div style={{ fontSize: 13.5 }}>
                        {selectedOrder.shipping_name}<br />
                        {selectedOrder.shipping_address1}<br />
                        {selectedOrder.shipping_city}, {selectedOrder.shipping_state} {selectedOrder.shipping_postal_code}
                      </div>
                    </div>
                    <div>
                      <div className="summary-row"><span className="text-muted">Subtotal</span><span>{formatPrice(selectedOrder.subtotal)}</span></div>
                      {Number(selectedOrder.discount_amount) > 0 && (
                        <div className="summary-row" style={{ color: 'var(--success)' }}><span>Discount</span><span>−{formatPrice(selectedOrder.discount_amount)}</span></div>
                      )}
                      <div className="summary-row"><span className="text-muted">Shipping</span><span>{Number(selectedOrder.shipping_fee) === 0 ? 'Free' : formatPrice(selectedOrder.shipping_fee)}</span></div>
                      <div className="summary-row summary-total"><span>Total</span><span>{formatPrice(selectedOrder.total_amount)}</span></div>
                    </div>
                  </div>

                  {selectedOrder.status === 'delivered' && selectedOrder.return_status === 'none' && (
                    <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                      <div className="form-label" style={{ marginBottom: 8 }}>Request a Return</div>
                      <div style={{ display: 'flex', gap: 10 }}>
                        <input className="form-input" placeholder="Reason for return (e.g. size runs small)" value={returnReason} onChange={(e) => setReturnReason(e.target.value)} />
                        <button type="button" className="btn btn-secondary" onClick={() => handleRequestReturn(selectedOrder.order_number)}>Submit</button>
                      </div>
                    </div>
                  )}
                  {selectedOrder.return_status !== 'none' && (
                    <div className="alert alert-success" style={{ marginTop: 16 }}>
                      Return status: <strong style={{ textTransform: 'capitalize' }}>{selectedOrder.return_status}</strong>
                    </div>
                  )}
                </div>
              ) : (
                <div className="card">
                  <h2 style={{ fontSize: 18, marginBottom: 14 }}>Order History</h2>
                  {orders.length === 0 ? (
                    <div className="empty-state" style={{ padding: '40px 16px' }}>
                      <h3>No orders yet</h3>
                      <Link to="/shop" className="btn btn-primary btn-sm" style={{ marginTop: 10 }}>Start Shopping</Link>
                    </div>
                  ) : (
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr>
                        </thead>
                        <tbody>
                          {orders.map((o) => (
                            <tr key={o.id}>
                              <td><strong>{o.order_number}</strong></td>
                              <td>{formatDate(o.created_at)}</td>
                              <td>{o.items.length}</td>
                              <td>{formatPrice(o.total_amount)}</td>
                              <td><span className={`badge ${statusBadgeClass(o.status)}`}>{o.status}</span></td>
                              <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedOrder(o)}>Details</button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'addresses' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="card">
                <h2 style={{ fontSize: 18, marginBottom: 14 }}>Saved Addresses</h2>
                {addresses.length === 0 ? (
                  <p className="text-muted" style={{ fontSize: 13.5 }}>No saved addresses yet.</p>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
                    {addresses.map((a) => (
                      <div key={a.id} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 14 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <strong>{a.full_name}</strong>
                          <span className="badge badge-muted">{a.label}</span>
                        </div>
                        <div className="text-muted" style={{ fontSize: 13, lineHeight: 1.5 }}>
                          {a.address_line1}<br />
                          {a.address_line2 && <>{a.address_line2}<br /></>}
                          {a.city}, {a.state} {a.postal_code}<br />
                          {a.phone}
                        </div>
                        <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)', paddingLeft: 0, marginTop: 8 }} onClick={() => handleDeleteAddress(a.id)}>
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card">
                <h3 style={{ fontSize: 16, marginBottom: 14 }}>Add New Address</h3>
                <form onSubmit={handleAddAddress} style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 580 }}>
                  <div className="form-row">
                    <div className="form-group"><label className="form-label">Full Name</label><input className="form-input" required value={addressForm.full_name} onChange={(e) => setAddressForm({ ...addressForm, full_name: e.target.value })} /></div>
                    <div className="form-group"><label className="form-label">Phone</label><input className="form-input" required value={addressForm.phone} onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })} /></div>
                  </div>
                  <div className="form-group"><label className="form-label">Address Line 1</label><input className="form-input" required value={addressForm.address_line1} onChange={(e) => setAddressForm({ ...addressForm, address_line1: e.target.value })} /></div>
                  <div className="form-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                    <div className="form-group"><label className="form-label">City</label><input className="form-input" required value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} /></div>
                    <div className="form-group"><label className="form-label">State</label><input className="form-input" required value={addressForm.state} onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })} /></div>
                    <div className="form-group"><label className="form-label">Postal Code</label><input className="form-input" required value={addressForm.postal_code} onChange={(e) => setAddressForm({ ...addressForm, postal_code: e.target.value })} /></div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Label</label>
                      <select className="form-select" value={addressForm.label} onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}>
                        <option value="home">Home</option>
                        <option value="work">Work</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>
                  <div><button type="submit" className="btn btn-primary">Save Address</button></div>
                </form>
              </div>
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 16 }}>Saved Wishlist</h2>
              {wishlist.length === 0 ? (
                <div className="empty-state" style={{ padding: '40px 16px' }}>
                  <h3>No saved footwear yet</h3>
                  <Link to="/shop" className="btn btn-primary btn-sm" style={{ marginTop: 10 }}>Browse Collection</Link>
                </div>
              ) : (
                <div className="product-grid-3" onClick={() => setTimeout(fetchWishlist, 300)}>
                  {wishlist.map((w) => <ProductCard key={w.id} product={w.product} />)}
                </div>
              )}
            </div>
          )}

          {tab === 'password' && (
            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 16 }}>Change Password</h2>
              <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 420 }}>
                <div className="form-group"><label className="form-label">Current Password</label><input type="password" className="form-input" required value={pwForm.current_password} onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">New Password</label><input type="password" className="form-input" required minLength={8} value={pwForm.new_password} onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Confirm New Password</label><input type="password" className="form-input" required minLength={8} value={pwForm.new_password_confirm} onChange={(e) => setPwForm({ ...pwForm, new_password_confirm: e.target.value })} /></div>
                <div><button type="submit" className="btn btn-primary">Update Password</button></div>
              </form>
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
