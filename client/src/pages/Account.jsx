import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/StoreContext';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Delhi', 'Gujarat', 'Haryana', 'Karnataka', 'Kerala',
  'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana',
  'Uttar Pradesh', 'West Bengal',
];

export default function Account() {
  const { user, loading, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState({ name: '', phone: '' });
  const [addresses, setAddresses] = useState([]);
  const [addressForm, setAddressForm] = useState({
    full_name: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: 'Maharashtra',
    pincode: '',
    is_default: true,
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      setProfile({ name: user.name || '', phone: user.phone || '' });
      api.get('/auth/addresses').then((res) => setAddresses(res.data.addresses)).catch(() => {});
    }
  }, [user, loading]);

  if (loading) return <div className="container empty">Loading…</div>;
  if (!user) return <Navigate to="/login?redirect=/account" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;

  async function saveProfile(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await updateProfile(profile);
      setMessage('Profile updated');
      setTimeout(() => setMessage(''), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update profile');
    } finally {
      setBusy(false);
    }
  }

  async function saveAddress(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/auth/addresses', addressForm);
      setAddresses((list) => [data.address, ...list]);
      setMessage('Address saved');
      setAddressForm((f) => ({ ...f, line1: '', line2: '', city: '', pincode: '' }));
      setTimeout(() => setMessage(''), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save address');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container" style={{ paddingBottom: '3rem' }}>
      <h1 className="page-title">Your Account</h1>
      <p className="muted" style={{ marginTop: 0 }}>
        Standard customer account — manage profile, addresses, and orders. All products are sold by Swastik Handicrafts.
      </p>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="account-cards">
        <Link to="/orders" className="account-card">
          <strong>Your Orders</strong>
          <span className="muted">Track, return, or view order details</span>
        </Link>
        <Link to="/shop" className="account-card">
          <strong>Keep shopping</strong>
          <span className="muted">Browse the Swastik Handicrafts store</span>
        </Link>
        <button
          type="button"
          className="account-card"
          onClick={() => {
            logout();
            navigate('/login');
          }}
        >
          <strong>Sign out</strong>
          <span className="muted">Securely log out of your account</span>
        </button>
      </div>

      <div className="checkout-layout" style={{ paddingTop: '0.5rem' }}>
        <form className="panel form-grid" onSubmit={saveProfile}>
          <h3 style={{ marginTop: 0, color: 'var(--wine)' }}>Login & security</h3>
          <label>
            Name
            <input required value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          </label>
          <label>
            Email
            <input value={user.email} disabled />
          </label>
          <label>
            Mobile
            <input
              pattern="[6-9][0-9]{9}"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              placeholder="10-digit mobile"
            />
          </label>
          <button className="btn btn-primary" type="submit" disabled={busy}>Save profile</button>
        </form>

        <form className="panel form-grid" onSubmit={saveAddress}>
          <h3 style={{ marginTop: 0, color: 'var(--wine)' }}>Your Addresses</h3>
          {addresses.length > 0 && (
            <div className="address-list">
              {addresses.map((a) => (
                <div key={a.id} className="shipping-box" style={{ marginTop: 0 }}>
                  <strong>{a.full_name}</strong>
                  {a.is_default ? <span className="status" style={{ marginLeft: 8 }}>Default</span> : null}
                  <div className="muted">
                    {a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />
                    {a.city}, {a.state} — {a.pincode}<br />
                    {a.phone}
                  </div>
                </div>
              ))}
            </div>
          )}
          <label>
            Full name
            <input required name="full_name" value={addressForm.full_name} onChange={(e) => setAddressForm({ ...addressForm, full_name: e.target.value })} />
          </label>
          <label>
            Mobile
            <input required pattern="[6-9][0-9]{9}" value={addressForm.phone} onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })} />
          </label>
          <label>
            Address
            <input required value={addressForm.line1} onChange={(e) => setAddressForm({ ...addressForm, line1: e.target.value })} />
          </label>
          <div className="form-grid two">
            <label>
              City
              <input required value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} />
            </label>
            <label>
              Pincode
              <input required pattern="[1-9][0-9]{5}" value={addressForm.pincode} onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })} />
            </label>
          </div>
          <label>
            State
            <select value={addressForm.state} onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <button className="btn btn-primary" type="submit" disabled={busy}>Add address</button>
        </form>
      </div>
    </div>
  );
}
