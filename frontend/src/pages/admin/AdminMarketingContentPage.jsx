import React, { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPrice, statusBadgeClass } from '../../utils/format';

export function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({ code: '', description: '', discount_type: 'percent', discount_value: '10', min_order_amount: '0' });

  const load = useCallback(() => api.get('/admin/coupons/').then((r) => setCoupons(r.data)), []);
  useEffect(() => { load().catch(() => {}); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons/', form);
      setForm({ code: '', description: '', discount_type: 'percent', discount_value: '10', min_order_amount: '0' });
      showToast('Coupon created');
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/admin/coupons/${id}/`);
    load();
    showToast('Coupon deleted');
  };

  return (
    <div>
      <h1 style={{ fontSize: 22, marginBottom: 18 }}>Coupon Management</h1>
      <div className="card" style={{ marginBottom: 20 }}>
        <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, alignItems: 'end' }}>
          <div className="form-group"><label className="form-label">Code</label><input className="form-input" required placeholder="SOLE15" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></div>
          <div className="form-group"><label className="form-label">Type</label>
            <select className="form-select" value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })}>
              <option value="percent">Percent (%)</option>
              <option value="fixed">Fixed (₹)</option>
            </select>
          </div>
          <div className="form-group"><label className="form-label">Value</label><input type="number" className="form-input" required value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Min Order (₹)</label><input type="number" className="form-input" value={form.min_order_amount} onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Description</label><input className="form-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <button type="submit" className="btn btn-primary" style={{ height: 42 }}>Add Coupon</button>
        </form>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Code</th><th>Discount</th><th>Min Order</th><th>Used</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.code}</strong><div className="text-caption">{c.description}</div></td>
                  <td>{c.discount_type === 'percent' ? `${c.discount_value}%` : formatPrice(c.discount_value)}</td>
                  <td>{formatPrice(c.min_order_amount)}</td>
                  <td>{c.used_count}</td>
                  <td><span className={`badge ${c.is_active ? 'badge-success' : 'badge-muted'}`}>{c.is_active ? 'Active' : 'Inactive'}</span></td>
                  <td><button type="button" className="icon-btn" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(c.id)}><Trash2 size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminBannersPage() {
  const { showToast } = useToast();
  const [banners, setBanners] = useState([]);
  const [form, setForm] = useState({ title: '', eyebrow: '', subtitle: '', cta_label: 'Shop Now', cta_link: '/shop', placement: 'hero' });
  const [image, setImage] = useState(null);

  const load = useCallback(() => api.get('/admin/banners/').then((r) => setBanners(r.data)), []);
  useEffect(() => { load().catch(() => {}); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!image) { showToast('Please select a banner image', 'error'); return; }
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    fd.append('image', image);
    try {
      await api.post('/admin/banners/', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      showToast('Banner uploaded');
      setForm({ title: '', eyebrow: '', subtitle: '', cta_label: 'Shop Now', cta_link: '/shop', placement: 'hero' });
      setImage(null);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const toggle = async (b) => {
    await api.patch(`/admin/banners/${b.id}/`, { is_active: !b.is_active });
    load();
  };

  const remove = async (id) => {
    await api.delete(`/admin/banners/${id}/`);
    load();
    showToast('Banner removed');
  };

  return (
    <div>
      <h1 style={{ fontSize: 22, marginBottom: 18 }}>Banner Management</h1>
      <div className="card" style={{ marginBottom: 20 }}>
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <input className="form-input" required placeholder="Headline" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <input className="form-input" placeholder="Eyebrow" value={form.eyebrow} onChange={(e) => setForm({ ...form, eyebrow: e.target.value })} />
            <select className="form-select" value={form.placement} onChange={(e) => setForm({ ...form, placement: e.target.value })}>
              <option value="hero">Hero Banner</option>
              <option value="promo_primary">Promo Primary</option>
              <option value="promo_secondary">Promo Secondary</option>
            </select>
          </div>
          <div className="form-row" style={{ gridTemplateColumns: '2fr 1fr 1fr auto' }}>
            <input className="form-input" placeholder="Subtitle" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
            <input className="form-input" placeholder="CTA link" value={form.cta_link} onChange={(e) => setForm({ ...form, cta_link: e.target.value })} />
            <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0] || null)} />
            <button type="submit" className="btn btn-primary btn-sm">Add Banner</button>
          </div>
        </form>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 16 }}>
        {banners.map((b) => (
          <div key={b.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <img src={b.image} alt={b.title} style={{ width: '100%', height: 160, objectFit: 'cover' }} />
            <div style={{ padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span className="badge badge-muted">{b.placement}</span>
                <button type="button" className={`badge ${b.is_active ? 'badge-success' : 'badge-danger'}`} style={{ border: 'none', cursor: 'pointer' }} onClick={() => toggle(b)}>
                  {b.is_active ? 'Active' : 'Hidden'}
                </button>
              </div>
              <strong style={{ fontSize: 14 }}>{b.title}</strong>
              <div style={{ marginTop: 10 }}>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(b.id)}>Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminReviewsPage() {
  const { showToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const load = useCallback(() => api.get('/admin/reviews/').then((r) => setReviews(r.data)), []);
  useEffect(() => { load().catch(() => {}); }, [load]);

  const toggle = async (r) => {
    await api.patch(`/admin/reviews/${r.id}/`, { is_approved: !r.is_approved });
    load();
    showToast('Review visibility updated');
  };

  const remove = async (id) => {
    await api.delete(`/admin/reviews/${id}/`);
    load();
    showToast('Review deleted');
  };

  return (
    <div>
      <h1 style={{ fontSize: 22, marginBottom: 18 }}>Product Reviews</h1>
      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Product</th><th>Customer</th><th>Rating</th><th>Review</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {reviews.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.product_name}</strong></td>
                  <td>{r.user_email}</td>
                  <td>{r.rating}/5</td>
                  <td><strong>{r.title}</strong><div className="text-caption">{r.comment}</div></td>
                  <td>
                    <button type="button" className={`badge ${r.is_approved ? 'badge-success' : 'badge-warning'}`} style={{ border: 'none', cursor: 'pointer' }} onClick={() => toggle(r)}>
                      {r.is_approved ? 'Approved' : 'Hidden'}
                    </button>
                  </td>
                  <td><button type="button" className="icon-btn" style={{ color: 'var(--danger)' }} onClick={() => remove(r.id)}><Trash2 size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminMessagesPage() {
  const { showToast } = useToast();
  const [data, setData] = useState({ messages: [], subscribers: [] });
  const load = useCallback(() => api.get('/admin/messages/').then((r) => setData(r.data)), []);
  useEffect(() => { load().catch(() => {}); }, [load]);

  const setStatus = async (id, status) => {
    await api.patch(`/admin/messages/${id}/`, { status });
    load();
    showToast('Status updated');
  };

  const deleteSub = async (id) => {
    await api.delete(`/admin/subscribers/${id}/`);
    load();
    showToast('Subscriber deleted via SQL DELETE');
  };

  return (
    <div>
      <h1 style={{ fontSize: 22, marginBottom: 18 }}>Contact Messages & Subscribers</h1>
      <div className="card" style={{ marginBottom: 22 }}>
        <h2 style={{ fontSize: 16, marginBottom: 14 }}>Contact Messages ({data.messages.length})</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>From</th><th>Subject & Message</th><th>Date</th><th>Status</th></tr></thead>
            <tbody>
              {data.messages.map((m) => (
                <tr key={m.id}>
                  <td><strong>{m.name}</strong><div className="text-caption">{m.email}</div></td>
                  <td><strong>{m.subject}</strong><div className="text-caption">{m.message}</div></td>
                  <td>{formatDate(m.created_at)}</td>
                  <td>
                    <select className="form-select" style={{ height: 32, fontSize: 12.5, width: 110 }} value={m.status} onChange={(e) => setStatus(m.id, e.target.value)}>
                      <option value="new">New</option>
                      <option value="read">Read</option>
                      <option value="replied">Replied</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: 16, marginBottom: 14 }}>Newsletter Subscribers ({data.subscribers.length})</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Email</th><th>Subscribed</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {data.subscribers.map((s) => (
                <tr key={s.id}>
                  <td>{s.email}</td>
                  <td>{formatDate(s.subscribed_at)}</td>
                  <td><span className={`badge ${statusBadgeClass(s.is_active ? 'completed' : 'cancelled')}`}>{s.is_active ? 'Active' : 'Unsubscribed'}</span></td>
                  <td><button type="button" className="icon-btn" style={{ color: 'var(--danger)' }} onClick={() => deleteSub(s.id)}><Trash2 size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminContentPage() {
  const { showToast } = useToast();
  const [pages, setPages] = useState([]);
  const [active, setActive] = useState(null);
  const [bodyJson, setBodyJson] = useState('[]');

  useEffect(() => {
    api.get('/admin/content/').then((r) => {
      setPages(r.data);
      if (r.data[0]) {
        setActive(r.data[0]);
        setBodyJson(JSON.stringify(r.data[0].body, null, 2));
      }
    }).catch(() => {});
  }, []);

  const selectPage = (p) => {
    setActive(p);
    setBodyJson(JSON.stringify(p.body, null, 2));
  };

  const handleSave = async () => {
    try {
      const parsed = JSON.parse(bodyJson);
      const res = await api.put(`/admin/content/${active.slug}/`, {
        title: active.title,
        subtitle: active.subtitle,
        body: parsed,
      });
      setPages((prev) => prev.map((p) => (p.slug === res.data.slug ? res.data : p)));
      showToast('Page content saved');
    } catch {
      showToast('Invalid JSON format', 'error');
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: 22, marginBottom: 18 }}>Website Content Management</h1>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {pages.map((p) => (
          <button key={p.slug} type="button" className={`btn btn-sm ${active?.slug === p.slug ? 'btn-primary' : 'btn-secondary'}`} onClick={() => selectPage(p)}>
            {p.title}
          </button>
        ))}
      </div>
      {active && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-row">
            <div className="form-group"><label className="form-label">Page Title</label><input className="form-input" value={active.title} onChange={(e) => setActive({ ...active, title: e.target.value })} /></div>
            <div className="form-group"><label className="form-label">Subtitle</label><input className="form-input" value={active.subtitle} onChange={(e) => setActive({ ...active, subtitle: e.target.value })} /></div>
          </div>
          <div className="form-group">
            <label className="form-label">Sections JSON ([{`{ "heading": "...", "text": "..." }`}])</label>
            <textarea className="form-textarea" style={{ minHeight: 240, fontFamily: 'monospace', fontSize: 13 }} value={bodyJson} onChange={(e) => setBodyJson(e.target.value)} />
          </div>
          <div><button type="button" className="btn btn-primary" onClick={handleSave}>Save Page Content</button></div>
        </div>
      )}
    </div>
  );
}
