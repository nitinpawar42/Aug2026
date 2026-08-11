import { Link } from 'react-router-dom';
import { formatINR } from '../components/ProductCard';
import { useCart } from '../context/StoreContext';

export default function Cart() {
  const { items, subtotal, updateQty, removeItem } = useCart();

  if (items.length === 0) {
    return (
      <div className="container empty">
        <h2 className="page-title">Your cart is empty</h2>
        <p>Browse the shop and add something you love.</p>
        <Link to="/shop" className="btn btn-primary">Go to shop</Link>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 className="page-title">Cart</h1>
      <div className="cart-layout">
        <div>
          {items.map((item) => (
            <div className="line-item" key={item.product_id}>
              {item.image_url ? (
                <img src={item.image_url} alt={item.name} />
              ) : (
                <div className="media-fallback-thumb">{item.name.slice(0, 1)}</div>
              )}
              <div>
                <strong>{item.name}</strong>
                <div style={{ color: 'var(--muted)', marginTop: 4 }}>{formatINR(item.price)} each</div>
                <div className="qty-row" style={{ margin: '0.6rem 0 0' }}>
                  <button type="button" onClick={() => updateQty(item.product_id, item.quantity - 1)}>−</button>
                  <span>{item.quantity}</span>
                  <button type="button" onClick={() => updateQty(item.product_id, item.quantity + 1)}>+</button>
                  <button
                    type="button"
                    className="nav-btn"
                    style={{ marginLeft: '0.5rem', color: 'var(--coral)' }}
                    onClick={() => removeItem(item.product_id)}
                  >
                    Remove
                  </button>
                </div>
              </div>
              <strong>{formatINR(item.price * item.quantity)}</strong>
            </div>
          ))}
        </div>

        <aside className="panel">
          <h3 style={{ marginTop: 0, color: 'var(--wine)' }}>Order summary</h3>
          <div className="summary-row">
            <span>Subtotal</span>
            <span>{formatINR(subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <span>Calculated at checkout</span>
          </div>
          <div className="summary-row total">
            <span>Estimated</span>
            <span>{formatINR(subtotal)}</span>
          </div>
          <Link to="/checkout" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
            Proceed to checkout
          </Link>
        </aside>
      </div>
    </div>
  );
}
