import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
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
    <footer className="site-footer-v2">
      <div className="container">
        <div className="footer-v2-top">
          <div className="footer-v2-brand">
            <Link to="/" className="brand-wordmark" style={{ marginBottom: 10 }}>
              <span className="brand-wordmark-bar" aria-hidden="true" />
              <span>URBANE SOLE</span>
            </Link>
            <p className="text-muted" style={{ fontSize: 13.5, maxWidth: 260 }}>
              Understated everyday footwear crafted with lasting materials.
            </p>
          </div>

          <div className="footer-v2-links">
            <div>
              <div className="footer-heading">Shop</div>
              <div className="footer-links">
                <Link to="/shop">All Footwear</Link>
                <Link to="/shop?collection=new">New Arrivals</Link>
                <Link to="/shop?collection=bestseller">Best Sellers</Link>
              </div>
            </div>
            <div>
              <div className="footer-heading">Help</div>
              <div className="footer-links">
                <Link to="/about">About</Link>
                <Link to="/contact">Contact</Link>
                <Link to="/faq">FAQ</Link>
                <Link to="/return-policy">Returns</Link>
              </div>
            </div>
          </div>

          <div className="footer-v2-news">
            <div className="footer-heading">Updates</div>
            <form onSubmit={handleSubscribe} className="footer-v2-form">
              <input
                type="email"
                className="form-input"
                placeholder="Email for new drops"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={submitting} aria-label="Subscribe">
                <ArrowRight size={15} />
              </button>
            </form>
          </div>
        </div>

        <div className="footer-v2-bottom">
          <span>© {new Date().getFullYear()} URBANE SOLE</span>
          <div className="footer-v2-legal">
            <Link to="/shipping-policy">Shipping</Link>
            <Link to="/privacy-policy">Privacy</Link>
            <Link to="/terms">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
