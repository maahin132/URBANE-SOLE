import React, { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPrice, statusBadgeClass } from '../../utils/format';

const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
const RETURN_STATUSES = ['none', 'requested', 'approved', 'refunded', 'rejected'];

export default function AdminOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [activeOrder, setActiveOrder] = useState(null);

  const loadOrders = useCallback(() => {
    const params = {};
    if (statusFilter) params.status = statusFilter;
    if (search.trim()) params.search = search.trim();
    api.get('/admin/orders/', { params }).then((r) => setOrders(r.data)).catch(() => {});
  }, [statusFilter, search]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const updateOrder = async (orderId, payload) => {
    try {
      const res = await api.patch(`/admin/orders/${orderId}/`, payload);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data : o)));
      if (activeOrder?.id === orderId) setActiveOrder(res.data);
      showToast('Order updated');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22 }}>Order Management</h1>
          <p className="text-caption">{orders.length} orders found</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <input className="form-input" style={{ width: 210, height: 36 }} placeholder="Search order #, name..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="form-select" style={{ width: 160, height: 36 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Order #</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th>Return</th><th></th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td><strong>{o.order_number}</strong></td>
                  <td>{o.shipping_name}<div className="text-caption">{o.customer_email}</div></td>
                  <td>{formatDate(o.created_at)}</td>
                  <td>{formatPrice(o.total_amount)}</td>
                  <td>
                    <select
                      className="form-select"
                      style={{ height: 32, fontSize: 12.5, width: 130 }}
                      value={o.status}
                      onChange={(e) => updateOrder(o.id, { status: e.target.value })}
                    >
                      {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td><span className={`badge ${statusBadgeClass(o.return_status)}`}>{o.return_status}</span></td>
                  <td><button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveOrder(o)}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {activeOrder && (
        <div className="overlay" onClick={() => setActiveOrder(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h3>Order {activeOrder.order_number}</h3>
              <button type="button" className="icon-btn" onClick={() => setActiveOrder(null)}><X size={18} /></button>
            </div>
            <div className="form-row" style={{ marginBottom: 14 }}>
              <div className="form-group">
                <label className="form-label">Order Status</label>
                <select className="form-select" value={activeOrder.status} onChange={(e) => updateOrder(activeOrder.id, { status: e.target.value })}>
                  {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Return / Refund Status</label>
                <select className="form-select" value={activeOrder.return_status} onChange={(e) => updateOrder(activeOrder.id, { return_status: e.target.value })}>
                  {RETURN_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            {activeOrder.return_reason && (
              <div className="alert" style={{ background: 'var(--warning-bg)', color: 'var(--warning)', marginBottom: 14 }}>
                Return reason: {activeOrder.return_reason}
              </div>
            )}
            <div style={{ fontSize: 13.5, marginBottom: 14 }}>
              <strong>Shipping To:</strong> {activeOrder.shipping_name}, {activeOrder.shipping_address1}, {activeOrder.shipping_city}, {activeOrder.shipping_state} {activeOrder.shipping_postal_code} ({activeOrder.shipping_phone})
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Item</th><th>Size</th><th>Qty</th><th>Total</th></tr></thead>
                <tbody>
                  {activeOrder.items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.product_name}<div className="text-caption">{item.color_name} · {item.sku}</div></td>
                      <td>{item.size_label}</td>
                      <td>{item.quantity}</td>
                      <td>{formatPrice(item.line_total)}</td>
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
