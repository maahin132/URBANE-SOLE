import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.post('/newsletter/', { email });
      showToast(res.data.message);
      setEmail('');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand-logo" style={{ marginBottom: 12 }}>
              <span className="brand-logo-mark">U</span>
              <span>URBANE SOLE</span>
            </Link>
            <p className="text-muted" style={{ fontSize: 13.5, maxWidth: 300, lineHeight: 1.65 }}>
              Modern, understated footwear crafted for everyday movement. Full-grain leathers, breathable knits, and lasting silhouettes.
            </p>
          </div>

          <div>
            <div className="footer-heading">Shop</div>
            <div className="footer-links">
              <Link to="/shop">All Footwear</Link>
              <Link to="/shop?collection=new">New Arrivals</Link>
              <Link to="/shop?collection=bestseller">Best Sellers</Link>
              <Link to="/shop?collection=trending">Trending</Link>
              <Link to="/shop?collection=sale">Offers</Link>
            </div>
          </div>

          <div>
            <div className="footer-heading">Company</div>
            <div className="footer-links">
              <Link to="/about">About Us</Link>
              <Link to="/contact">Contact Us</Link>
              <Link to="/faq">FAQ</Link>
              <Link to="/account?tab=orders">Track Order</Link>
            </div>
          </div>

          <div>
            <div className="footer-heading">Policies</div>
            <div className="footer-links">
              <Link to="/shipping-policy">Shipping Policy</Link>
              <Link to="/return-policy">Returns & Refunds</Link>
              <Link to="/privacy-policy">Privacy Policy</Link>
              <Link to="/terms">Terms & Conditions</Link>
            </div>
          </div>

          <div>
            <div className="footer-heading">Newsletter</div>
            <p className="text-muted" style={{ fontSize: 13, marginBottom: 12 }}>
              Receive seasonal launches and private archive invitations.
            </p>
            <form onSubmit={handleSubscribe} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                {submitting ? 'Joining...' : 'Subscribe'}
              </button>
            </form>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} URBANE SOLE. All rights reserved.</span>
          <span>Mumbai · Bengaluru · New Delhi</span>
        </div>
      </div>
    </footer>
  );
}
