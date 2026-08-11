import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/StoreContext';

function AdminShield() {
  return (
    <div className="admin-shield-wrap" role="status" aria-live="polite">
      <svg className="admin-shield blink" viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <linearGradient id="shieldGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>
        <path
          fill="url(#shieldGrad)"
          d="M32 4L10 12v16c0 14.5 9.4 28 22 32 12.6-4 22-17.5 22-32V12L32 4z"
        />
        <path
          fill="none"
          stroke="#fff"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M22 32l7 7 13-14"
        />
      </svg>
      <div className="admin-shield-label">Admin access detected</div>
    </div>
  );
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('demo@swastikhandicrafts.in');
  const [password, setPassword] = useState('demo1234');
  const [isAdminCreds, setIsAdminCreds] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const emailOk = email.trim().length > 5;
    const passOk = password.length >= 6;
    if (!emailOk || !passOk) {
      setIsAdminCreds(false);
      return undefined;
    }

    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post('/auth/admin-probe', { email, password });
        setIsAdminCreds(Boolean(data.isAdmin));
      } catch {
        setIsAdminCreds(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [email, password]);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await login(email, password);
      if (user.role === 'admin') {
        navigate('/admin');
        return;
      }
      navigate(params.get('redirect') || '/shop');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container auth-layout">
      <h1 className="page-title">Welcome back</h1>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>
        Sign in to checkout with Razorpay and track orders.
      </p>

      {isAdminCreds && <AdminShield />}

      {error && <div className="alert alert-error">{error}</div>}
      <form className={`panel form-grid ${isAdminCreds ? 'admin-login-panel' : ''}`} onSubmit={handleSubmit}>
        <label>
          Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button
          className={`btn ${isAdminCreds ? 'btn-admin' : 'btn-primary'}`}
          type="submit"
          disabled={loading}
        >
          {loading ? 'Signing in…' : isAdminCreds ? 'Enter admin console' : 'Sign in'}
        </button>
        <div className="alert alert-info" style={{ marginBottom: 0 }}>
          Customer: demo@swastikhandicrafts.in / demo1234
          <br />
          Admin: admin@swastikhandicrafts.in / admin1234
        </div>
      </form>
      <p>
        New here? <Link to="/register">Create an account</Link>
      </p>
    </div>
  );
}
