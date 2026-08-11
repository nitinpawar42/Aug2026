import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { formatINR } from '../components/ProductCard';
import { useAuth } from '../context/StoreContext';
import { buildTimeline } from '../utils/orderTracking';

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
    if (user.role === 'admin') {
      navigate('/admin');
      return;
    }
    api
      .get('/orders')
      .then((res) => setOrders(res.data.orders))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load orders'));
  }, [user, navigate]);

  if (!user || user.role === 'admin') return null;

  return (
    <div className="container">
      <div className="account-heading">
        <div>
          <h1 className="page-title">Your Orders</h1>
          <p className="muted" style={{ marginTop: 0 }}>
            Track packages sold and shipped by Swastik Handicrafts — like your Amazon order history.
          </p>
        </div>
        <Link to="/account" className="btn btn-ghost">Your Account</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {orders.length === 0 ? (
        <div className="empty">
          <p>No orders yet.</p>
          <Link to="/shop" className="btn btn-primary">Continue shopping</Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((o) => (
            <Link to={`/orders/${o.id}`} className="order-row amazon-order-row" key={o.id}>
              <div>
                <div className="muted">ORDER # {o.order_number}</div>
                <strong style={{ display: 'block', marginTop: 4 }}>
                  {o.status === 'delivered' ? 'Delivered' : o.status === 'shipped' ? 'On the way' : 'Order placed'}
                </strong>
                <div className="muted" style={{ marginTop: 4 }}>
                  {new Date(o.created_at).toLocaleString('en-IN')}
                  {o.tracking_number ? ` · AWB ${o.tracking_number}` : ''}
                  {o.shipping_courier ? ` · ${o.shipping_courier}` : ''}
                </div>
                <div className="muted">Sold by Swastik Handicrafts</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div><span className="status">{o.status}</span></div>
                <strong>{formatINR(o.total)}</strong>
                <div className="muted">Payment {o.payment_status}</div>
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
  const timeline = buildTimeline(order);

  return (
    <div className="container" style={{ paddingBottom: '3rem' }}>
      <Link to="/orders" className="muted">← Back to Your Orders</Link>
      <h1 className="page-title">Track package</h1>
      <p className="muted" style={{ marginTop: 0 }}>Order {order.order_number}</p>

      {params.get('success') && (
        <div className="alert alert-success">Payment successful — Swastik Handicrafts will confirm and ship your order.</div>
      )}

      <div className="checkout-layout">
        <div className="panel">
          <h3 style={{ marginTop: 0, color: 'var(--wine)' }}>Shipping status</h3>
          <ol className="track-timeline">
            {timeline.map((step) => (
              <li key={step.label} className={`${step.done ? 'done' : ''} ${step.bad ? 'bad' : ''}`}>
                <strong>{step.label}</strong>
                {step.detail && <div className="muted">{step.detail}</div>}
                {step.at && <div className="muted">{new Date(step.at).toLocaleString('en-IN')}</div>}
              </li>
            ))}
          </ol>

          {order.tracking_number && (
            <div className="shipping-box">
              <strong>Tracking ID:</strong> {order.tracking_number}
              <div className="muted">
                {order.shipping_courier || 'Courier'} · ETA ~{order.shipping_eta_days || '—'} days
              </div>
              {order.tracking_url && (
                <a href={order.tracking_url} target="_blank" rel="noreferrer" className="btn btn-ghost" style={{ marginTop: '0.75rem' }}>
                  Open carrier tracking
                </a>
              )}
              {order.shipping_notes && <p style={{ marginBottom: 0 }}>{order.shipping_notes}</p>}
            </div>
          )}

          <h3 style={{ color: 'var(--wine)' }}>Items</h3>
          {order.items.map((item) => (
            <div className="summary-row" key={item.id}>
              <span>{item.product_name} × {item.quantity}</span>
              <span>{formatINR(item.unit_price * item.quantity)}</span>
            </div>
          ))}
          <div className="summary-row">
            <span>Shipping</span>
            <span>{formatINR(order.shipping_fee)}</span>
          </div>
          <div className="summary-row">
            <span>GST</span>
            <span>{formatINR(order.tax)}</span>
          </div>
          <div className="summary-row total">
            <span>Order total</span>
            <span>{formatINR(order.total)}</span>
          </div>
        </div>

        <aside className="panel">
          <h3 style={{ marginTop: 0, color: 'var(--wine)' }}>Delivery address</h3>
          <p style={{ marginTop: 0 }}>
            {addr.full_name}<br />
            {addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}<br />
            {addr.city}, {addr.state} — {addr.pincode}<br />
            Phone: {addr.phone}
          </p>
          <div className="shipping-box">
            <div><strong>Sold by</strong> Swastik Handicrafts</div>
            <div className="muted">Single official seller · ships from store warehouse</div>
            <div style={{ marginTop: 8 }}>
              <span className="status">{order.status}</span> · payment {order.payment_status}
            </div>
            {order.razorpay_payment_id && (
              <p className="muted" style={{ marginBottom: 0 }}>
                Payment ID: {order.razorpay_payment_id}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
