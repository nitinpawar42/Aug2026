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
            Curated Indian goods delivered to every pincode — pay securely with Razorpay,
            see live shipping before you checkout.
          </p>
          <div className="hero-actions">
            <Link to="/shop" className="btn btn-gold">
              Shop the collection
            </Link>
            <Link to="/login" className="btn btn-ghost" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}>
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>Why shop here</h2>
              <p>Built for India — INR pricing, GST-ready totals, and courier estimates by pincode.</p>
            </div>
          </div>
          <div className="product-grid">
            <div>
              <h3 style={{ color: 'var(--forest)', marginTop: 0 }}>Razorpay checkout</h3>
              <p style={{ color: 'var(--muted)' }}>UPI, cards, netbanking and wallets in one secure flow.</p>
            </div>
            <div>
              <h3 style={{ color: 'var(--forest)', marginTop: 0 }}>Pincode shipping</h3>
              <p style={{ color: 'var(--muted)' }}>Live rate & ETA using India Post lookup plus zone-based courier pricing.</p>
            </div>
            <div>
              <h3 style={{ color: 'var(--forest)', marginTop: 0 }}>Made-in-India picks</h3>
              <p style={{ color: 'var(--muted)' }}>Handloom, home, gourmet and everyday essentials from Indian makers.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
