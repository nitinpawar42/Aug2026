import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/StoreContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function update(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register(form);
      navigate('/shop');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container auth-layout">
      <h1 className="page-title">Create account</h1>
      <p style={{ color: 'var(--muted)', marginTop: 0 }}>Join Swastik Handicrafts for faster checkout across India.</p>
      {error && <div className="alert alert-error">{error}</div>}
      <form className="panel form-grid" onSubmit={handleSubmit}>
        <label>
          Full name
          <input name="name" required value={form.name} onChange={update} />
        </label>
        <label>
          Email
          <input name="email" type="email" required value={form.email} onChange={update} />
        </label>
        <label>
          Mobile
          <input name="phone" pattern="[6-9][0-9]{9}" value={form.phone} onChange={update} placeholder="10-digit mobile" />
        </label>
        <label>
          Password
          <input name="password" type="password" required minLength={6} value={form.password} onChange={update} />
        </label>
        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? 'Creating…' : 'Create account'}
        </button>
      </form>
      <p>
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </div>
  );
}
