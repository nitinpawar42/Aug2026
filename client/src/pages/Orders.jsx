import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { formatINR } from '../components/ProductCard';
import { useAuth } from '../context/StoreContext';

export function Orders() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login?redirect=/orders');
      return;
    }
    api
      .get('/orders')
      .then((res) => setOrders(res.data.orders))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load orders'));
  }, [user, navigate]);

  if (!user) return null;

  return (
    <div className="container">
      <h1 className="page-title">Your orders</h1>
      {error && <div className="alert alert-error">{error}</div>}
      {orders.length === 0 ? (
        <div className="empty">
          <p>No orders yet.</p>
          <Link to="/shop" className="btn btn-primary">Start shopping</Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((o) => (
            <Link to={`/orders/${o.id}`} className="order-row" key={o.id}>
              <div>
                <strong>{o.order_number}</strong>
                <div style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
                  {new Date(o.created_at).toLocaleString('en-IN')} · {o.shipping_courier}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div><span className="status">{o.status}</span></div>
                <strong>{formatINR(o.total)}</strong>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function OrderDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      navigate(`/login?redirect=/orders/${id}`);
      return;
    }
    api
      .get(`/orders/${id}`)
      .then((res) => setOrder(res.data.order))
      .catch((err) => setError(err.response?.data?.error || 'Order not found'));
  }, [id, user, navigate]);

  if (!user) return null;
  if (error) return <div className="container empty">{error}</div>;
  if (!order) return <div className="container empty">Loading…</div>;

  const addr = order.shipping_address;

  return (
    <div className="container" style={{ paddingBottom: '3rem' }}>
      <h1 className="page-title">Order {order.order_number}</h1>
      {params.get('success') && (
        <div className="alert alert-success">Payment successful — your order is confirmed.</div>
      )}

      <div className="checkout-layout">
        <div className="panel">
          <h3 style={{ marginTop: 0, color: 'var(--forest)' }}>Items</h3>
          {order.items.map((item) => (
            <div className="summary-row" key={item.id}>
              <span>{item.product_name} × {item.quantity}</span>
              <span>{formatINR(item.unit_price * item.quantity)}</span>
            </div>
          ))}
          <div className="summary-row">
            <span>Shipping ({order.shipping_courier})</span>
            <span>{formatINR(order.shipping_fee)}</span>
          </div>
          <div className="summary-row">
            <span>GST</span>
            <span>{formatINR(order.tax)}</span>
          </div>
          <div className="summary-row total">
            <span>Total</span>
            <span>{formatINR(order.total)}</span>
          </div>
        </div>

        <aside className="panel">
          <h3 style={{ marginTop: 0, color: 'var(--forest)' }}>Delivery</h3>
          <p style={{ marginTop: 0 }}>
            {addr.full_name}<br />
            {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />
            {addr.city}, {addr.state} — {addr.pincode}<br />
            Phone: {addr.phone}
          </p>
          <div><span className="status">{order.status}</span> · payment {order.payment_status}</div>
          {order.razorpay_payment_id && (
            <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
              Payment ID: {order.razorpay_payment_id}
            </p>
          )}
          <p style={{ color: 'var(--muted)' }}>
            Estimated delivery in {order.shipping_eta_days} days
          </p>
        </aside>
      </div>
    </div>
  );
}
