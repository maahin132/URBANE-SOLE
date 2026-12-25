import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Header() {
  const { user, logout } = useAuth();
  const { cart, setDrawerOpen } = useCart();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [catOpen, setCatOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    api.get('/categories/').then((res) => setCategories(res.data)).catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
  };

  const handleLogout = async () => {
    await logout();
    setUserOpen(false);
    navigate('/');
  };

  return (
    <>
      <div className="announcement-bar">
        Free shipping over ₹4,999 · 30-day size exchanges
      </div>

      <header className="site-header site-header-v2">
        <div className="container header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <Link to="/" className="brand-wordmark">
              <span className="brand-wordmark-bar" aria-hidden="true" />
              <span>URBANE SOLE</span>
            </Link>
          </div>

          <nav className="nav-pill-group" aria-label="Primary">
            <NavLink to="/" end className={({ isActive }) => `nav-pill-link ${isActive ? 'active' : ''}`}>
              Home
            </NavLink>

            <div
              className="nav-item"
              onMouseEnter={() => setCatOpen(true)}
              onMouseLeave={() => setCatOpen(false)}
            >
              <button
                type="button"
                className="nav-pill-link"
                onClick={() => navigate('/shop')}
              >
                Shop <ChevronDown size={13} />
              </button>
              <AnimatePresence>
                {catOpen && (
                  <motion.div
                    className="nav-dropdown"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.16 }}
                  >
                    <Link to="/shop" onClick={() => setCatOpen(false)}>All Footwear</Link>
                    <Link to="/shop?collection=new" onClick={() => setCatOpen(false)}>New Arrivals</Link>
                    <Link to="/shop?collection=bestseller" onClick={() => setCatOpen(false)}>Best Sellers</Link>
                    <div style={{ height: 1, background: 'var(--border)', margin: '6px 8px' }} />
                    {categories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/shop?category=${cat.slug}`}
                        onClick={() => setCatOpen(false)}
                      >
                        <span>{cat.name}</span>
                        <span className="text-caption">{cat.product_count}</span>
                      </Link>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <NavLink to="/about" className={({ isActive }) => `nav-pill-link ${isActive ? 'active' : ''}`}>
              About
            </NavLink>
            <NavLink to="/contact" className={({ isActive }) => `nav-pill-link ${isActive ? 'active' : ''}`}>
              Contact
            </NavLink>
          </nav>

          <div className="header-actions-v2">
            <button
              type="button"
              className="header-search-trigger"
              onClick={() => setSearchOpen((o) => !o)}
              aria-label="Search shoes"
            >
              <Search size={15} />
              <span>Search</span>
            </button>

            <div className="nav-item">
              <button
                type="button"
                className="icon-btn-v2"
                onClick={() => (user ? setUserOpen((o) => !o) : navigate('/login'))}
                aria-label="Account"
              >
                <User size={16} />
              </button>
              <AnimatePresence>
                {user && userOpen && (
                  <motion.div
                    className="nav-dropdown"
                    style={{ left: 'auto', right: 0 }}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.16 }}
                    onMouseLeave={() => setUserOpen(false)}
                  >
                    <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{user.full_name}</div>
                      <div className="text-caption">{user.email}</div>
                    </div>
                    <Link to="/account" onClick={() => setUserOpen(false)}>My Account</Link>
                    <Link to="/account?tab=orders" onClick={() => setUserOpen(false)}>Orders</Link>
                    <Link to="/account?tab=wishlist" onClick={() => setUserOpen(false)}>Wishlist</Link>
                    {user.is_admin_user && (
                      <Link to="/admin-panel" onClick={() => setUserOpen(false)}>Admin Dashboard</Link>
                    )}
                    <button type="button" onClick={handleLogout}>Sign Out</button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              className="bag-btn-v2"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open shopping bag"
            >
              <ShoppingBag size={15} />
              <span>Bag</span>
              {cart.item_count > 0 && <span className="bag-count-v2">{cart.item_count}</span>}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {searchOpen && (
            <motion.div
              className="search-popover"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <div className="container">
                <form className="search-popover-form" onSubmit={handleSearch}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Search sneakers, loafers, chelsea boots..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    autoFocus
                  />
                  <button type="submit" className="btn btn-primary">Search</button>
                  <button type="button" className="icon-btn" onClick={() => setSearchOpen(false)} aria-label="Close search">
                    <X size={18} />
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="mobile-drawer-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              className="mobile-drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span className="brand-wordmark"><span className="brand-wordmark-bar" />URBANE SOLE</span>
                <button type="button" className="icon-btn" onClick={() => setMobileOpen(false)}>
                  <X size={18} />
                </button>
              </div>
              <Link to="/" className="mobile-nav-link" onClick={() => setMobileOpen(false)}>Home</Link>
              <Link to="/shop" className="mobile-nav-link" onClick={() => setMobileOpen(false)}>All Footwear</Link>
              <Link to="/shop?collection=new" className="mobile-nav-link" onClick={() => setMobileOpen(false)}>New Arrivals</Link>
              <Link to="/shop?collection=bestseller" className="mobile-nav-link" onClick={() => setMobileOpen(false)}>Best Sellers</Link>
              {categories.map((c) => (
                <Link key={c.id} to={`/shop?category=${c.slug}`} className="mobile-nav-link" onClick={() => setMobileOpen(false)}>
                  {c.name}
                </Link>
              ))}
              <Link to="/about" className="mobile-nav-link" onClick={() => setMobileOpen(false)}>About</Link>
              <Link to="/contact" className="mobile-nav-link" onClick={() => setMobileOpen(false)}>Contact</Link>
              <Link to={user ? '/account' : '/login'} className="mobile-nav-link" onClick={() => setMobileOpen(false)}>
                {user ? 'My Account' : 'Sign In'}
              </Link>
              {user?.is_admin_user && (
                <Link to="/admin-panel" className="mobile-nav-link" onClick={() => setMobileOpen(false)}>
                  Admin Dashboard
                </Link>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
