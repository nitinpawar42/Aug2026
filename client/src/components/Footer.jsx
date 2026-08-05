export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <strong style={{ color: 'var(--forest)', fontFamily: 'var(--font-display)' }}>BharatBazaar</strong>
          <div>Single-seller store · Razorpay payments · Trackable shipping</div>
        </div>
        <div>© {new Date().getFullYear()} BharatBazaar. Customer accounts with Amazon-style order tracking.</div>
      </div>
    </footer>
  );
}
