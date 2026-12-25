import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, Clock, IndianRupee, Package, ShoppingBag, Users } from 'lucide-react';
import api from '../../services/api';
import { formatDate, formatPrice, statusBadgeClass } from '../../utils/format';

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/overview/')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="skeleton" style={{ height: 320 }} />;
  }

  const s = data.summary;
  const chart = data.sales_chart || [];
  const maxRevenue = Math.max(...chart.map((c) => c.revenue), 1);

  const kpis = [
    { label: 'Total Sales', value: formatPrice(s.total_sales), icon: IndianRupee },
    { label: 'Total Orders', value: s.total_orders, icon: ShoppingBag },
    { label: 'Customers', value: s.total_customers, icon: Users },
    { label: 'Products', value: s.total_products, icon: Package },
    { label: 'Pending Orders', value: s.pending_orders, icon: Clock },
    { label: 'Low Stock Variants', value: s.low_stock_count, icon: AlertTriangle },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
        <div>
          <h1 style={{ fontSize: 22 }}>Dashboard Overview</h1>
          <p className="text-caption">Live metrics aggregated from MySQL via Django ORM and SQL reporting.</p>
        </div>
        <Link to="/admin-panel/reports" className="btn btn-secondary btn-sm">View SQL Reports</Link>
      </div>

      <div className="kpi-grid">
        {kpis.map(({ label, value, icon: Icon }) => (
          <div key={label} className="kpi-card">
            <div>
              <div className="kpi-label">{label}</div>
              <div className="kpi-value">{value}</div>
            </div>
            <div className="kpi-icon"><Icon size={18} /></div>
          </div>
        ))}
      </div>

      <div className="admin-grid-2">
        {/* Sales Overview Bar Chart */}
        <div className="card">
          <h2 style={{ fontSize: 16, marginBottom: 18 }}>Monthly Sales Overview</h2>
          {chart.length === 0 ? (
            <p className="text-muted" style={{ fontSize: 13.5 }}>No order revenue recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, height: 220, paddingTop: 20 }}>
              {chart.map((point) => {
                const heightPct = Math.max(8, (point.revenue / maxRevenue) * 100);
                return (
                  <div key={point.period} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end', gap: 8 }}>
                    <span className="text-caption" style={{ fontSize: 11 }}>{formatPrice(point.revenue)}</span>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${heightPct}%` }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      style={{ width: '100%', maxWidth: 48, background: 'var(--ink)', borderRadius: '4px 4px 0 0' }}
                      title={`${point.period}: ${point.order_count} orders`}
                    />
                    <span className="text-caption">{point.period}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 16 }}>Low Stock Alerts</h2>
            <Link to="/admin-panel/inventory" className="section-link" style={{ fontSize: 12 }}>Manage</Link>
          </div>
          {data.low_stock.length === 0 ? (
            <p className="text-muted" style={{ fontSize: 13.5 }}>All footwear variants are healthy.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Product</th><th>Size</th><th>Stock</th></tr></thead>
                <tbody>
                  {data.low_stock.map((row) => (
                    <tr key={row.variant_id}>
                      <td><strong style={{ fontSize: 13 }}>{row.product_name}</strong><div className="text-caption">{row.color_name}</div></td>
                      <td>{row.size_label}</td>
                      <td><span className={`badge ${row.available_quantity === 0 ? 'badge-danger' : 'badge-warning'}`}>{row.available_quantity}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ fontSize: 16 }}>Recent Orders</h2>
          <Link to="/admin-panel/orders" className="section-link" style={{ fontSize: 12 }}>All Orders</Link>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Order #</th><th>Customer</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th></tr>
            </thead>
            <tbody>
              {data.recent_orders.map((o) => (
                <tr key={o.id}>
                  <td><strong>{o.order_number}</strong></td>
                  <td>{o.shipping_name}<div className="text-caption">{o.customer_email}</div></td>
                  <td>{formatDate(o.created_at)}</td>
                  <td>{formatPrice(o.total_amount)}</td>
                  <td style={{ textTransform: 'uppercase', fontSize: 12 }}>{o.payment?.method || '—'}</td>
                  <td><span className={`badge ${statusBadgeClass(o.status)}`}>{o.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
