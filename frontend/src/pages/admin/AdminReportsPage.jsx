import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { formatPrice } from '../../utils/format';

export default function AdminReportsPage() {
  const [data, setData] = useState(null);
  const [minRevenue, setMinRevenue] = useState('0');

  const load = (rev) => {
    api.get('/admin/reports/', { params: { min_revenue: rev || 0 } })
      .then((r) => setData(r.data))
      .catch(() => {});
  };

  useEffect(() => {
    load(0);
  }, []);

  if (!data) return <div className="skeleton" style={{ height: 320 }} />;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22 }}>Sales Reports & SQL Reference</h1>
          <p className="text-caption">Generated using parameterized raw SQL queries (`SELECT`, `JOIN`, `GROUP BY`, `HAVING`, `ORDER BY`).</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            type="number"
            className="form-input"
            style={{ width: 170, height: 36 }}
            placeholder="Min category revenue"
            value={minRevenue}
            onChange={(e) => setMinRevenue(e.target.value)}
          />
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => load(minRevenue)}>Filter HAVING</button>
        </div>
      </div>

      <div className="admin-grid-2">
        <div className="card">
          <h2 style={{ fontSize: 16, marginBottom: 14 }}>Revenue by Category</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Category</th><th>Orders</th><th>Units Sold</th><th>Revenue</th></tr></thead>
              <tbody>
                {data.sales_by_category.map((row) => (
                  <tr key={row.category_id}>
                    <td><strong>{row.category_name}</strong></td>
                    <td>{row.orders_count}</td>
                    <td>{row.units_sold}</td>
                    <td>{formatPrice(row.total_revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <h2 style={{ fontSize: 16, marginBottom: 14 }}>Top Customers</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Customer</th><th>Orders</th><th>Total Spent</th><th>Avg Order</th></tr></thead>
              <tbody>
                {data.top_customers.map((c) => (
                  <tr key={c.user_id}>
                    <td><strong>{c.first_name} {c.last_name}</strong><div className="text-caption">{c.email}</div></td>
                    <td>{c.order_count}</td>
                    <td>{formatPrice(c.total_spent)}</td>
                    <td>{formatPrice(c.avg_order_value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, marginBottom: 14 }}>Top Selling Footwear</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Shoe</th><th>Brand</th><th>Category</th><th>Units Sold</th><th>Revenue</th></tr></thead>
            <tbody>
              {data.top_products.map((p) => (
                <tr key={p.product_id}>
                  <td><strong>{p.product_name}</strong></td>
                  <td>{p.brand_name}</td>
                  <td>{p.category_name}</td>
                  <td>{p.units_sold}</td>
                  <td>{formatPrice(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Parameterized SQL Learning Section */}
      <h2 style={{ fontSize: 18, marginBottom: 14 }}>SQL Queries Behind These Reports</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {data.sql_reference.map((q) => (
          <div key={q.title} className="card">
            <h3 style={{ fontSize: 15, marginBottom: 6 }}>{q.title}</h3>
            <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 12 }}>{q.explanation}</p>
            <div className="sql-code">{q.query}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
