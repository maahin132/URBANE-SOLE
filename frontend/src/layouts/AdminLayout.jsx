import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  ExternalLink,
  FileText,
  Image,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  ShoppingBag,
  Star,
  Tag,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/admin-panel', end: true, label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin-panel/products', label: 'Products', icon: Package },
  { to: '/admin-panel/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin-panel/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin-panel/customers', label: 'Customers', icon: Users },
  { to: '/admin-panel/coupons', label: 'Coupons', icon: Tag },
  { to: '/admin-panel/banners', label: 'Banners', icon: Image },
  { to: '/admin-panel/reviews', label: 'Reviews', icon: Star },
  { to: '/admin-panel/messages', label: 'Messages', icon: MessageSquare },
  { to: '/admin-panel/content', label: 'Site Content', icon: FileText },
  { to: '/admin-panel/reports', label: 'SQL Reports', icon: BarChart3 },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span className="admin-brand-title">URBANE SOLE</span>
          <span className="badge" style={{ background: 'rgba(255,255,255,0.12)', color: '#fff', fontSize: 9 }}>ADMIN</span>
        </div>

        <nav className="admin-nav">
          {NAV_ITEMS.map(({ to, end, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={16} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div style={{ padding: '14px 12px', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Link to="/" className="admin-nav-link">
            <ExternalLink size={15} />
            <span>View Storefront</span>
          </Link>
          <button
            type="button"
            className="admin-nav-link"
            style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left' }}
            onClick={handleLogout}
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>
            Signed in as <strong style={{ color: 'var(--ink)' }}>{user?.email}</strong>
          </div>
          <span className="badge badge-muted" style={{ textTransform: 'capitalize' }}>{user?.role}</span>
        </header>

        <div className="admin-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
