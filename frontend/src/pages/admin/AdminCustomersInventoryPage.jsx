import React, { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPrice, statusBadgeClass } from '../../utils/format';

export function AdminCustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);

  const load = useCallback(() => {
    api.get('/admin/customers/', { params: search ? { search } : {} })
      .then((r) => setCustomers(r.data))
      .catch(() => {});
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const viewCustomer = async (id) => {
    const res = await api.get(`/admin/customers/${id}/`);
    setSelected(res.data);
  };

  const toggleActive = async (c) => {
    try {
      await api.patch(`/admin/customers/${c.id}/`, { is_active: !c.is_active });
      showToast(c.is_active ? 'Account suspended' : 'Account reactivated');
      load();
      if (selected?.id === c.id) setSelected({ ...selected, is_active: !c.is_active });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22 }}>Customer Management</h1>
          <p className="text-caption">{customers.length} registered customers</p>
        </div>
        <input className="form-input" style={{ width: 240, height: 36 }} placeholder="Search name or email..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Customer</th><th>Phone</th><th>Joined</th><th>Orders</th><th>Spent</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.full_name}</strong><div className="text-caption">{c.email}</div></td>
                  <td>{c.phone || '—'}</td>
                  <td>{formatDate(c.date_joined)}</td>
                  <td>{c.order_count}</td>
                  <td>{formatPrice(c.total_spent)}</td>
                  <td>
                    <button
                      type="button"
                      className={`badge ${c.is_active ? 'badge-success' : 'badge-danger'}`}
                      style={{ border: 'none', cursor: 'pointer' }}
                      onClick={() => toggleActive(c)}
                    >
                      {c.is_active ? 'Active' : 'Suspended'}
                    </button>
                  </td>
                  <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => viewCustomer(c.id)}>Profile</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div className="overlay" onClick={() => setSelected(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <h3>{selected.first_name} {selected.last_name}</h3>
                <div className="text-caption">{selected.email} · {selected.phone || 'No phone'}</div>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelected(null)}><X size={18} /></button>
            </div>
            <h4 style={{ fontSize: 14, marginBottom: 10 }}>Order History ({selected.orders.length})</h4>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Order</th><th>Date</th><th>Total</th><th>Status</th></tr></thead>
                <tbody>
                  {selected.orders.map((o) => (
                    <tr key={o.id}>
                      <td><strong>{o.order_number}</strong></td>
                      <td>{formatDate(o.created_at)}</td>
                      <td>{formatPrice(o.total_amount)}</td>
                      <td><span className={`badge ${statusBadgeClass(o.status)}`}>{o.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminInventoryPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [lowOnly, setLowOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [draftQty, setDraftQty] = useState({});

  const load = useCallback(() => {
    api.get('/admin/inventory/', { params: { low_only: lowOnly, search } })
      .then((r) => setRows(r.data))
      .catch(() => {});
  }, [lowOnly, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdate = async (variantId) => {
    const qty = draftQty[variantId];
    if (qty === undefined || qty === '') return;
    try {
      await api.patch(`/admin/inventory/${variantId}/`, { quantity: Number(qty) });
      showToast('Stock updated via SQL UPDATE');
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22 }}>Inventory Management</h1>
          <p className="text-caption">Manage stock levels per shoe size & color variant.</p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <label className="filter-option">
            <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
            <span>Low stock only</span>
          </label>
          <input className="form-input" style={{ width: 220, height: 36 }} placeholder="Search SKU or shoe..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>SKU</th><th>Product</th><th>Color</th><th>Size</th><th>Available</th><th>Update Stock</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.variant_id}>
                  <td><code style={{ fontSize: 12 }}>{r.sku}</code></td>
                  <td><strong>{r.product_name}</strong><div className="text-caption">{r.brand_name}</div></td>
                  <td>{r.color_name}</td>
                  <td>{r.size_label}</td>
                  <td>
                    <span className={`badge ${r.available_quantity === 0 ? 'badge-danger' : r.available_quantity <= r.low_stock_threshold ? 'badge-warning' : 'badge-success'}`}>
                      {r.available_quantity}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input
                        type="number"
                        min="0"
                        className="form-input"
                        style={{ width: 82, height: 32, fontSize: 13 }}
                        defaultValue={r.quantity}
                        onChange={(e) => setDraftQty({ ...draftQty, [r.variant_id]: e.target.value })}
                      />
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleUpdate(r.variant_id)}>Save</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
