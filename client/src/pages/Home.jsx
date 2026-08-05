import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-media" aria-hidden="true" />
        <div className="hero-pattern" aria-hidden="true" />
        <div className="hero-content">
          <h1 className="hero-brand">
            Bharat<em>Bazaar</em>
          </h1>
          <p className="hero-copy">
            India’s single-seller store — shop, pay with Razorpay, and track delivery
            from one official seller account, just like Amazon Your Orders.
          </p>
          <div className="hero-actions">
            <Link to="/shop" className="btn btn-gold">
              Start shopping
            </Link>
            <Link to="/login" className="btn btn-ghost" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}>
              Sign in to your account
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>Shop with confidence</h2>
              <p>One seller. One catalog. Full order tracking for every customer account.</p>
            </div>
          </div>
          <div className="product-grid">
            <div>
              <h3 style={{ color: 'var(--forest)', marginTop: 0 }}>Sold by BharatBazaar</h3>
              <p style={{ color: 'var(--muted)' }}>
                No marketplace sellers — every item is fulfilled by the store admin.
              </p>
            </div>
            <div>
              <h3 style={{ color: 'var(--forest)', marginTop: 0 }}>Your Account</h3>
              <p style={{ color: 'var(--muted)' }}>
                Standard customer access: profile, saved addresses, and Your Orders tracking.
              </p>
            </div>
            <div>
              <h3 style={{ color: 'var(--forest)', marginTop: 0 }}>Track every package</h3>
              <p style={{ color: 'var(--muted)' }}>
                After payment, the seller confirms, adds AWB details, and you follow status live.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
