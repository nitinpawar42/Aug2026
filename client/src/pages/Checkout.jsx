import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { formatINR } from '../components/ProductCard';
import { useAuth, useCart } from '../context/StoreContext';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jammu & Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Checkout() {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    full_name: user?.name || '',
    phone: user?.phone || '',
    line1: '',
    line2: '',
    city: '',
    state: 'Maharashtra',
    pincode: '',
  });
  const [shipping, setShipping] = useState(null);
  const [shippingError, setShippingError] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [demoNote, setDemoNote] = useState('');

  useEffect(() => {
    if (!user) navigate('/login?redirect=/checkout');
  }, [user, navigate]);

  useEffect(() => {
    const pin = address.pincode;
    if (!/^[1-9][0-9]{5}$/.test(pin) || items.length === 0) {
      setShipping(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLookingUp(true);
      setShippingError('');
      try {
        const { data } = await api.post('/shipping/calculate', {
          pincode: pin,
          items: items.map((i) => ({ weight_grams: i.weight_grams, quantity: i.quantity })),
        });
        setShipping(data);
        if (data.destination?.city && data.destination.source === 'india-post') {
          setAddress((a) => ({
            ...a,
            city: a.city || data.destination.city,
            state: data.destination.state || a.state,
          }));
        }
      } catch (err) {
        setShipping(null);
        setShippingError(err.response?.data?.error || 'Could not calculate shipping');
      } finally {
        setLookingUp(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [address.pincode, items]);

  if (!user) return null;

  if (items.length === 0) {
    return (
      <div className="container empty">
        <h2 className="page-title">Nothing to checkout</h2>
        <Link to="/shop" className="btn btn-primary">Shop now</Link>
      </div>
    );
  }

  const tax = Math.round(subtotal * 0.05 * 100) / 100;
  const shippingFee = shipping?.fee || 0;
  const total = Math.round((subtotal + shippingFee + tax) * 100) / 100;

  function updateField(e) {
    const { name, value } = e.target;
    setAddress((a) => ({ ...a, [name]: value }));
  }

  async function completeDemoPayment(orderId, razorpayOrderId) {
    const { data } = await api.post('/orders/verify-payment', {
      order_id: orderId,
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: `pay_demo_${Date.now()}`,
      razorpay_signature: 'demo_signature',
    });
    clearCart();
    navigate(`/orders/${data.order.id}?success=1`);
  }

  async function handlePay(e) {
    e.preventDefault();
    setError('');
    setDemoNote('');
    if (!shipping?.ok) {
      setError('Enter a valid serviceable Indian pincode to continue');
      return;
    }

    setPaying(true);
    try {
      const { data } = await api.post('/orders/checkout', { items, address });
      const { order, razorpay } = data;

      if (razorpay.demo) {
        setDemoNote('Razorpay keys not configured — completing order in demo payment mode.');
        await completeDemoPayment(order.id, razorpay.order_id);
        return;
      }

      const ready = await loadRazorpay();
      if (!ready) {
        setError('Failed to load Razorpay SDK');
        return;
      }

      const rzp = new window.Razorpay({
        key: razorpay.key,
        amount: razorpay.amount,
        currency: razorpay.currency,
        name: razorpay.name,
        description: razorpay.description,
        order_id: razorpay.order_id,
        prefill: razorpay.prefill,
        theme: { color: '#0F3D2E' },
        handler: async (response) => {
          try {
            const verify = await api.post('/orders/verify-payment', {
              order_id: order.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            clearCart();
            navigate(`/orders/${verify.data.order.id}?success=1`);
          } catch (err) {
            setError(err.response?.data?.error || 'Payment verification failed');
          }
        },
      });

      rzp.on('payment.failed', (resp) => {
        setError(resp.error?.description || 'Payment failed');
      });

      rzp.open();
    } catch (err) {
      setError(err.response?.data?.error || 'Checkout failed');
    } finally {
      setPaying(false);
    }
  }

  return (
    <div className="container">
      <h1 className="page-title">Checkout</h1>
      {error && <div className="alert alert-error">{error}</div>}
      {demoNote && <div className="alert alert-info">{demoNote}</div>}

      <form className="checkout-layout" onSubmit={handlePay}>
        <div className="panel">
          <h3 style={{ marginTop: 0, color: 'var(--forest)' }}>Delivery address</h3>
          <div className="form-grid">
            <div className="form-grid two">
              <label>
                Full name
                <input name="full_name" required value={address.full_name} onChange={updateField} />
              </label>
              <label>
                Mobile
                <input name="phone" required pattern="[6-9][0-9]{9}" title="10-digit Indian mobile" value={address.phone} onChange={updateField} />
              </label>
            </div>
            <label>
              Address line 1
              <input name="line1" required value={address.line1} onChange={updateField} />
            </label>
            <label>
              Address line 2
              <input name="line2" value={address.line2} onChange={updateField} />
            </label>
            <div className="form-grid two">
              <label>
                Pincode
                <input name="pincode" required pattern="[1-9][0-9]{5}" value={address.pincode} onChange={updateField} placeholder="6-digit PIN" />
              </label>
              <label>
                City
                <input name="city" required value={address.city} onChange={updateField} />
              </label>
            </div>
            <label>
              State
              <select name="state" value={address.state} onChange={updateField}>
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="shipping-box">
            {lookingUp && <div>Calculating shipping…</div>}
            {shippingError && <div style={{ color: 'var(--coral)' }}>{shippingError}</div>}
            {shipping?.ok && (
              <div>
                <strong>{shipping.courier}</strong> · {formatINR(shipping.fee)}
                <div style={{ marginTop: 4, color: 'var(--muted)', fontSize: '0.92rem' }}>
                  Zone: {shipping.zone} · ETA {shipping.eta_days_min}–{shipping.eta_days_max} days
                  {shipping.destination?.city ? ` · ${shipping.destination.city}, ${shipping.destination.state}` : ''}
                </div>
              </div>
            )}
            {!lookingUp && !shipping && !shippingError && (
              <div style={{ color: 'var(--muted)' }}>Enter pincode to see delivery charges</div>
            )}
          </div>
        </div>

        <aside className="panel">
          <h3 style={{ marginTop: 0, color: 'var(--forest)' }}>Pay with Razorpay</h3>
          {items.map((i) => (
            <div className="summary-row" key={i.product_id}>
              <span>{i.name} × {i.quantity}</span>
              <span>{formatINR(i.price * i.quantity)}</span>
            </div>
          ))}
          <div className="summary-row">
            <span>Subtotal</span>
            <span>{formatINR(subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <span>{shipping ? formatINR(shippingFee) : '—'}</span>
          </div>
          <div className="summary-row">
            <span>GST (5%)</span>
            <span>{formatINR(tax)}</span>
          </div>
          <div className="summary-row total">
            <span>Total</span>
            <span>{formatINR(total)}</span>
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} disabled={paying || !shipping?.ok}>
            {paying ? 'Processing…' : `Pay ${formatINR(total)}`}
          </button>
          <p style={{ fontSize: '0.85rem', color: 'var(--muted)', marginBottom: 0 }}>
            UPI · Cards · Netbanking · Wallets. Add Razorpay test keys in server `.env` for live checkout UI.
          </p>
        </aside>
      </form>
    </div>
  );
}
