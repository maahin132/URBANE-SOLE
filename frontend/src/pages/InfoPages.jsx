import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Mail, MapPin, Phone } from 'lucide-react';
import api, { extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { PageTransition } from '../components/MotionPrimitives';

export function ContentPage({ slug, fallbackTitle }) {
  const [content, setContent] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    api.get(`/content/${slug}/`)
      .then((res) => setContent(res.data))
      .catch(() => setContent(null));
  }, [slug]);

  const sections = Array.isArray(content?.body) ? content.body : [];

  return (
    <PageTransition>
      <div className="page-header">
        <div className="container">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>{content?.title || fallbackTitle}</span>
          </div>
          <h1 className="page-title">{content?.title || fallbackTitle}</h1>
          {content?.subtitle && <p className="text-muted" style={{ fontSize: 14, marginTop: 4 }}>{content.subtitle}</p>}
        </div>
      </div>

      <div className="container">
        <div className="prose-card">
          {slug === 'faq' ? (
            sections.map((item, idx) => (
              <div key={idx} className="faq-item">
                <button
                  type="button"
                  className="faq-q"
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                >
                  <span>{item.heading}</span>
                  <ChevronDown
                    size={16}
                    style={{ transform: openFaq === idx ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}
                  />
                </button>
                {openFaq === idx && (
                  <p className="text-muted" style={{ fontSize: 14, lineHeight: 1.7, marginTop: 10 }}>
                    {item.text}
                  </p>
                )}
              </div>
            ))
          ) : (
            sections.map((sec, idx) => (
              <div key={idx} style={{ marginBottom: idx < sections.length - 1 ? 26 : 0 }}>
                <h2 style={{ fontSize: 18, marginBottom: 8 }}>{sec.heading}</h2>
                <p className="text-muted" style={{ fontSize: 14.5, lineHeight: 1.75 }}>{sec.text}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </PageTransition>
  );
}

export function ContactPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/contact/', form);
      setSent(res.data.message);
      setForm({ name: '', email: '', subject: '', message: '' });
      showToast('Message sent');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="page-header">
        <div className="container">
          <div className="breadcrumbs"><Link to="/">Home</Link><span>/</span><span>Contact Us</span></div>
          <h1 className="page-title">Contact Us</h1>
          <p className="text-muted" style={{ fontSize: 14, marginTop: 4 }}>Questions about sizing, orders, or wholesale? We reply within 1 business day.</p>
        </div>
      </div>

      <div className="container" style={{ padding: '36px 24px 64px' }}>
        <div className="cart-layout" style={{ padding: 0 }}>
          <div className="card">
            <h2 style={{ fontSize: 18, marginBottom: 16 }}>Send a Message</h2>
            {sent && <div className="alert alert-success" style={{ marginBottom: 14 }}>{sent}</div>}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input type="email" className="form-input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Subject</label>
                <input className="form-input" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Message</label>
                <textarea className="form-textarea" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
              </div>
              <div>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <h2 style={{ fontSize: 18 }}>Client Care</h2>
            <div style={{ display: 'flex', gap: 12 }}>
              <Mail size={18} style={{ color: 'var(--accent-warm)', marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>Email</div>
                <div className="text-muted" style={{ fontSize: 13.5 }}>support@urbanesole.com</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <Phone size={18} style={{ color: 'var(--accent-warm)', marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>Phone</div>
                <div className="text-muted" style={{ fontSize: 13.5 }}>+91 22 4890 1120 (Mon–Sat, 10 AM – 7 PM)</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <MapPin size={18} style={{ color: 'var(--accent-warm)', marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>Flagship Studio</div>
                <div className="text-muted" style={{ fontSize: 13.5 }}>14 Kala Ghoda, Fort, Mumbai 400001</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
