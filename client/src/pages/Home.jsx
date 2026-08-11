import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-media" aria-hidden="true" />
        <div className="hero-pattern" aria-hidden="true" />
        <div className="hero-content">
          <div className="hero-eyebrow">Handcrafted in Pune</div>
          <h1 className="hero-brand">
            Swastik <em>Handicrafts</em>
          </h1>
          <p className="hero-copy">
            An elegant atelier of fibre idols and heritage murtis — Ganpati, Swami Samarth,
            Shivaji Maharaj, and festive décor, sold and shipped by one trusted seller.
          </p>
          <div className="hero-actions">
            <Link to="/shop" className="btn btn-gold">
              Explore the collection
            </Link>
            <Link
              to="/login"
              className="btn btn-ghost"
              style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}
            >
              Sign in to your account
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>Crafted with devotion</h2>
              <p>
                A refined digital boutique for Swastik Handicrafts — clearer than a basic shop grid,
                with the warmth of a Pune atelier.
              </p>
            </div>
          </div>
          <div className="product-grid">
            <div className="feature-block">
              <h3>Sacred collection</h3>
              <p>Ganesh, Devi, saints, and heritage figures finished in polyresin fibre.</p>
            </div>
            <div className="feature-block">
              <h3>Sold by Swastik</h3>
              <p>Single-seller store — no marketplace middlemen. Admin fulfills every order.</p>
            </div>
            <div className="feature-block">
              <h3>Track every murti</h3>
              <p>Pay with Razorpay, then follow packing and AWB updates in Your Orders.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
