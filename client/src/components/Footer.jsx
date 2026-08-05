export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <strong style={{ color: 'var(--forest)', fontFamily: 'var(--font-display)' }}>BharatBazaar</strong>
          <div>Pan-India delivery · Razorpay secure payments · GST invoices</div>
        </div>
        <div>© {new Date().getFullYear()} BharatBazaar. Built for Indian shoppers.</div>
      </div>
    </footer>
  );
}
