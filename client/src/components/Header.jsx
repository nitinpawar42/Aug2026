import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth, useCart } from '../context/StoreContext';

export default function Header() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="container nav">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <div className="brand-logo">भ</div>
          <div className="brand-mark">
            Bharat<span>Bazaar</span>
          </div>
        </Link>

        <button className="mobile-toggle" type="button" onClick={() => setOpen((v) => !v)} aria-label="Menu">
          Menu
        </button>

        <nav className={`nav-links ${open ? 'open' : ''}`}>
          <NavLink to="/shop" onClick={() => setOpen(false)}>
            Shop
          </NavLink>
          {user?.role === 'admin' ? (
            <NavLink to="/admin" onClick={() => setOpen(false)}>
              Seller hub
            </NavLink>
          ) : (
            <>
              <NavLink to="/orders" onClick={() => setOpen(false)}>
                Returns & Orders
              </NavLink>
              {user && (
                <NavLink to="/account" onClick={() => setOpen(false)}>
                  Account
                </NavLink>
              )}
            </>
          )}
          {user ? (
            <>
              <span style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                Hello, {user.name.split(' ')[0]}
              </span>
              <button
                className="nav-btn"
                type="button"
                onClick={() => {
                  logout();
                  setOpen(false);
                }}
              >
                Sign out
              </button>
            </>
          ) : (
            <NavLink to="/login" onClick={() => setOpen(false)}>
              Sign in
            </NavLink>
          )}
          <Link to="/cart" className="cart-link" onClick={() => setOpen(false)}>
            Cart
            {count > 0 && <span className="cart-badge">{count}</span>}
          </Link>
        </nav>
      </div>
    </header>
  );
}
