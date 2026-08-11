import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/client';
import { formatINR } from '../components/ProductCard';
import { useCart } from '../context/StoreContext';

export default function ProductDetail() {
  const { slug } = useParams();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    api
      .get(`/products/${slug}`)
      .then((res) => setProduct(res.data.product))
      .catch(() => setError('Product not found'));
  }, [slug]);

  if (error) {
    return (
      <div className="container empty">
        <p>{error}</p>
        <Link to="/shop" className="btn btn-primary">Back to shop</Link>
      </div>
    );
  }

  if (!product) {
    return <div className="container empty">Loading…</div>;
  }

  function handleAdd() {
    addItem(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  return (
    <div className="container product-detail">
      <div className="detail-media">
        {product.image_url ? (
          <img src={product.image_url} alt={product.name} />
        ) : (
          <div className="media-fallback detail-fallback">
            <span>{product.name}</span>
          </div>
        )}
        {product.video_url ? (
          <video className="product-video" controls src={product.video_url} poster={product.image_url || undefined} />
        ) : null}
      </div>
      <div className="detail-copy">
        <div className="category" style={{ color: 'var(--brass)', fontWeight: 600 }}>{product.category}</div>
        <h1>{product.name}</h1>
        <div className="price-row" style={{ marginBottom: '1rem' }}>
          <span className="price">{formatINR(product.price)}</span>
          {product.mrp > product.price && <span className="mrp">{formatINR(product.mrp)}</span>}
          <span className="rating">★ {product.rating}</span>
        </div>
        <p>{product.description}</p>
        <div className="shipping-box" style={{ marginBottom: '1rem' }}>
          <strong>Sold by Swastik Handicrafts</strong>
          <div className="muted">Single official seller · ships across India</div>
        </div>
        <p style={{ fontSize: '0.9rem' }}>
          Weight {product.weight_grams}g · {product.stock} in stock
        </p>

        <div className="qty-row">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease">−</button>
          <strong>{qty}</strong>
          <button type="button" onClick={() => setQty((q) => Math.min(product.stock, q + 1))} aria-label="Increase">+</button>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={handleAdd}>
            Add to cart
          </button>
          <Link to="/cart" className="btn btn-ghost">View cart</Link>
        </div>
        {added && <div className="alert alert-success" style={{ marginTop: '1rem' }}>Added to cart</div>}
      </div>
    </div>
  );
}
