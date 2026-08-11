export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <strong style={{ color: 'var(--wine)', fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>
            Swastik Handicrafts
          </strong>
          <div>Pune · Fibre idols · Heritage murtis · Festive décor</div>
          <div style={{ marginTop: 6 }}>Inspired by swastikhandicraftspune.com · Single seller store</div>
        </div>
        <div>
          Razorpay secure checkout · Pan-India shipping
          <div>© {new Date().getFullYear()} Swastik Handicrafts. All rights reserved.</div>
        </div>
      </div>
    </footer>
  );
}
