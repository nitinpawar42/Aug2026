import { Link } from 'react-router-dom';

function formatINR(n) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
}

export default function ProductCard({ product }) {
  const discount = product.mrp
    ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
    : 0;

  return (
    <article className="product-tile">
      <Link to={`/product/${product.slug}`} className="product-media">
        {product.image_url ? (
          <img src={product.image_url} alt={product.name} loading="lazy" />
        ) : (
          <div className="media-fallback">
            <span>{product.name}</span>
          </div>
        )}
        {product.video_url ? <span className="video-badge">Video</span> : null}
      </Link>
      <div className="product-meta">
        <Link to={`/product/${product.slug}`}>
          <h3>{product.name}</h3>
        </Link>
        <div className="category">{product.category}</div>
        <div className="sold-by">Sold by Swastik Handicrafts</div>
        <div className="price-row">
          <span className="price">{formatINR(product.price)}</span>
          {product.mrp > product.price && <span className="mrp">{formatINR(product.mrp)}</span>}
          {discount > 0 && <span className="rating">{discount}% off</span>}
        </div>
      </div>
    </article>
  );
}

export { formatINR };
