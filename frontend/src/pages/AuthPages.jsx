import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PageTransition } from '../components/MotionPrimitives';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from || '/account';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(form.email, form.password);
      showToast(`Welcome back, ${user.first_name || user.username}`);
      navigate(user.is_admin_user && from === '/account' ? '/admin-panel' : from, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="auth-wrap">
        <div className="card" style={{ padding: 30 }}>
          <h1 style={{ fontSize: 22, marginBottom: 6 }}>Sign In</h1>
          <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 22 }}>
            Access your orders, wishlist, and saved addresses.
          </p>
          {error && <div className="alert alert-error" style={{ marginBottom: 14 }}>{error}</div>}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label">Password</label>
                <Link to="/forgot-password" className="text-caption" style={{ textDecoration: 'underline' }}>Forgot?</Link>
              </div>
              <input type="password" className="form-input" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
          <p className="text-muted" style={{ fontSize: 13.5, textAlign: 'center', marginTop: 18 }}>
            New to URBANE SOLE? <Link to="/register" style={{ color: 'var(--ink)', fontWeight: 500, textDecoration: 'underline' }}>Create an account</Link>
          </p>
        </div>
      </div>
    </PageTransition>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    password: '',
    password_confirm: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      showToast('Account created. Welcome to URBANE SOLE.');
      navigate('/account');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="auth-wrap">
        <div className="card" style={{ padding: 30 }}>
          <h1 style={{ fontSize: 22, marginBottom: 6 }}>Create Account</h1>
          <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 22 }}>
            Track orders, manage sizing preferences, and check out faster.
          </p>
          {error && <div className="alert alert-error" style={{ marginBottom: 14 }}>{error}</div>}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input className="form-input" required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input className="form-input" required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone (Optional)</label>
              <input className="form-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Password</label>
                <input type="password" className="form-input" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <input type="password" className="form-input" required minLength={8} value={form.password_confirm} onChange={(e) => setForm({ ...form, password_confirm: e.target.value })} />
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
          <p className="text-muted" style={{ fontSize: 13.5, textAlign: 'center', marginTop: 18 }}>
            Already have an account? <Link to="/login" style={{ color: 'var(--ink)', fontWeight: 500, textDecoration: 'underline' }}>Sign in</Link>
          </p>
        </div>
      </div>
    </PageTransition>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/forgot-password/', { email });
      setMessage(res.data.message);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="auth-wrap">
        <div className="card" style={{ padding: 30 }}>
          <h1 style={{ fontSize: 22, marginBottom: 6 }}>Forgot Password</h1>
          <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 20 }}>
            Enter your account email and we will send a password reset link.
          </p>
          {message && <div className="alert alert-success" style={{ marginBottom: 14 }}>{message}</div>}
          {error && <div className="alert alert-error" style={{ marginBottom: 14 }}>{error}</div>}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
          <p className="text-muted" style={{ fontSize: 13, textAlign: 'center', marginTop: 16 }}>
            <Link to="/login" style={{ textDecoration: 'underline' }}>Back to Sign In</Link>
          </p>
        </div>
      </div>
    </PageTransition>
  );
}

export function ResetPasswordPage() {
  const { uid, token } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [form, setForm] = useState({ new_password: '', new_password_confirm: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/reset-password/', { uid, token, ...form });
      showToast(res.data.message);
      navigate('/login');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="auth-wrap">
        <div className="card" style={{ padding: 30 }}>
          <h1 style={{ fontSize: 22, marginBottom: 6 }}>Reset Password</h1>
          <p className="text-muted" style={{ fontSize: 13.5, marginBottom: 20 }}>
            Choose a new password with at least 8 characters.
          </p>
          {error && <div className="alert alert-error" style={{ marginBottom: 14 }}>{error}</div>}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input type="password" className="form-input" required minLength={8} value={form.new_password} onChange={(e) => setForm({ ...form, new_password: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input type="password" className="form-input" required minLength={8} value={form.new_password_confirm} onChange={(e) => setForm({ ...form, new_password_confirm: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </PageTransition>
  );
}
