import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { formatINR } from '../components/ProductCard';
import { useAuth } from '../context/StoreContext';
import { buildTimeline } from '../utils/orderTracking';

const EMPTY_PRODUCT = {
  name: '',
  description: '',
  price: '',
  mrp: '',
  category: '',
  weight_grams: 500,
  stock: 50,
  rating: 4.5,
};

function mediaKey() {
  return `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const ORDER_STATUSES = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];

function AdminGate({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="container empty">Loading…</div>;
  if (!user) return <Navigate to="/login?redirect=/admin" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export default function Admin() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('orders');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [shipForm, setShipForm] = useState({
    tracking_number: '',
    tracking_url: '',
    shipping_courier: '',
    shipping_eta_days: '',
    shipping_notes: '',
    status: 'shipped',
  });
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [editingId, setEditingId] = useState(null);
  const [mediaItems, setMediaItems] = useState([]);
  const [urlDraft, setUrlDraft] = useState({ type: 'image', url: '' });
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvResult, setCsvResult] = useState(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadAll() {
    const [s, o, p, c] = await Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/orders'),
      api.get('/admin/products'),
      api.get('/admin/categories'),
    ]);
    setStats(s.data);
    setOrders(o.data.orders);
    setProducts(p.data.products);
    setCategories(c.data.categories);
    if (!productForm.category && c.data.categories[0]) {
      setProductForm((f) => ({ ...f, category: c.data.categories[0].name }));
    }
  }

  useEffect(() => {
    loadAll().catch((err) => setError(err.response?.data?.error || 'Failed to load seller console'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedOrderId) {
      setSelectedOrder(null);
      return;
    }
    api
      .get(`/admin/orders/${selectedOrderId}`)
      .then((res) => {
        const order = res.data.order;
        setSelectedOrder(order);
        setShipForm({
          tracking_number: order.tracking_number || '',
          tracking_url: order.tracking_url || '',
          shipping_courier: order.shipping_courier || '',
          shipping_eta_days: order.shipping_eta_days || '',
          shipping_notes: order.shipping_notes || '',
          status: order.status === 'delivered' ? 'delivered' : 'shipped',
        });
      })
      .catch((err) => setError(err.response?.data?.error || 'Failed to load order'));
  }, [selectedOrderId]);

  const categoryOptions = useMemo(() => categories.map((c) => c.name), [categories]);

  function flash(msg) {
    setMessage(msg);
    setError('');
    setTimeout(() => setMessage(''), 2500);
  }

  async function refreshSelected() {
    if (!selectedOrderId) return;
    const res = await api.get(`/admin/orders/${selectedOrderId}`);
    setSelectedOrder(res.data.order);
    await loadAll();
  }

  async function confirmPayment(orderId) {
    setBusy(true);
    try {
      await api.post(`/admin/orders/${orderId}/confirm-payment`);
      flash('Payment confirmed');
      await refreshSelected();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not confirm payment');
    } finally {
      setBusy(false);
    }
  }

  async function saveShipping(e) {
    e.preventDefault();
    if (!selectedOrderId) return;
    setBusy(true);
    try {
      await api.put(`/admin/orders/${selectedOrderId}/shipping`, {
        ...shipForm,
        shipping_eta_days: shipForm.shipping_eta_days ? Number(shipForm.shipping_eta_days) : undefined,
      });
      flash('Shipping / tracking details saved');
      await refreshSelected();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save shipping');
    } finally {
      setBusy(false);
    }
  }

  async function updateOrderStatus(id, status) {
    await api.patch(`/admin/orders/${id}/status`, { status });
    flash(`Order marked ${status}`);
    if (selectedOrderId === id) await refreshSelected();
    else await loadAll();
  }

  async function uploadFiles(files, type) {
    const list = Array.from(files || []);
    if (!list.length) return;
    const body = new FormData();
    list.forEach((file) => {
      body.append(type === 'image' ? 'images' : 'videos', file);
    });
    setUploadingMedia(true);
    try {
      const { data } = await api.post('/admin/upload', body);
      const incoming = (data.media || []).map((item, index) => ({
        key: mediaKey(),
        type: item.type,
        url: item.url,
        is_primary: false,
        sort_order: mediaItems.length + index,
        preview: item.url,
      }));
      setMediaItems((prev) => {
        const next = [...prev, ...incoming];
        if (!next.some((m) => m.type === 'image' && m.is_primary)) {
          const firstImage = next.find((m) => m.type === 'image');
          if (firstImage) firstImage.is_primary = true;
        }
        return next.map((m, i) => ({ ...m, sort_order: i }));
      });
      flash(`${incoming.length} file(s) uploaded`);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploadingMedia(false);
    }
  }

  function addMediaUrl(e) {
    e.preventDefault();
    const url = urlDraft.url.trim();
    if (!url) return;
    setMediaItems((prev) => {
      const item = {
        key: mediaKey(),
        type: urlDraft.type,
        url,
        is_primary: urlDraft.type === 'image' && !prev.some((m) => m.type === 'image' && m.is_primary),
        sort_order: prev.length,
        preview: url,
      };
      return [...prev, item];
    });
    setUrlDraft({ type: 'image', url: '' });
  }

  function setPrimaryImage(key) {
    setMediaItems((prev) =>
      prev.map((item) => ({
        ...item,
        is_primary: item.type === 'image' ? item.key === key : false,
      }))
    );
  }

  function removeMedia(key) {
    setMediaItems((prev) => {
      const next = prev.filter((item) => item.key !== key);
      if (!next.some((m) => m.type === 'image' && m.is_primary)) {
        const firstImage = next.find((m) => m.type === 'image');
        if (firstImage) firstImage.is_primary = true;
      }
      return next.map((m, i) => ({ ...m, sort_order: i }));
    });
  }

  async function saveProduct(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const images = mediaItems.filter((m) => m.type === 'image');
      if (images.length === 0) {
        setError('Add at least one image and mark one as primary');
        setBusy(false);
        return;
      }
      if (!images.some((m) => m.is_primary)) {
        setError('Select one primary image');
        setBusy(false);
        return;
      }

      const payload = {
        ...productForm,
        price: Number(productForm.price),
        mrp: Number(productForm.mrp || productForm.price),
        weight_grams: Number(productForm.weight_grams),
        stock: Number(productForm.stock),
        rating: Number(productForm.rating),
        media: mediaItems.map((m, index) => ({
          type: m.type,
          url: m.url,
          is_primary: Boolean(m.is_primary),
          sort_order: index,
        })),
      };
      if (editingId) {
        await api.put(`/admin/products/${editingId}`, payload);
        flash('Product updated');
      } else {
        await api.post('/admin/products', payload);
        flash('Product listed on store');
      }
      setProductForm({ ...EMPTY_PRODUCT, category: categoryOptions[0] || '' });
      setMediaItems([]);
      setEditingId(null);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save product');
    } finally {
      setBusy(false);
    }
  }

  function editProduct(p) {
    setEditingId(p.id);
    setProductForm({
      name: p.name,
      description: p.description,
      price: p.price,
      mrp: p.mrp,
      category: p.category,
      weight_grams: p.weight_grams,
      stock: p.stock,
      rating: p.rating,
    });
    const existingMedia = (p.media && p.media.length
      ? p.media
      : [
          p.image_url ? { type: 'image', url: p.image_url, is_primary: 1 } : null,
          p.video_url ? { type: 'video', url: p.video_url, is_primary: 0 } : null,
        ].filter(Boolean)
    ).map((m, index) => ({
      key: mediaKey() + index,
      type: m.type,
      url: m.url,
      is_primary: Boolean(m.is_primary),
      sort_order: index,
      preview: m.url,
    }));
    setMediaItems(existingMedia);
    setTab('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteProduct(id) {
    if (!window.confirm('Remove this product from the store?')) return;
    await api.delete(`/admin/products/${id}`);
    flash('Product removed');
    await loadAll();
  }

  async function downloadCsvTemplate() {
    try {
      const res = await api.get('/admin/products/csv-template', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'swastik-products-template.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not download template');
    }
  }

  async function importCsvFile(file) {
    if (!file) return;
    setCsvImporting(true);
    setCsvResult(null);
    setError('');
    try {
      const body = new FormData();
      body.append('file', file);
      const { data } = await api.post('/admin/products/import-csv', body);
      setCsvResult(data);
      flash(data.message || `Imported ${data.createdCount} products`);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'CSV import failed');
    } finally {
      setCsvImporting(false);
    }
  }

  async function saveCategory(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/admin/categories', categoryForm);
      setCategoryForm({ name: '', description: '' });
      flash('Category created');
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create category');
    } finally {
      setBusy(false);
    }
  }

  async function deleteCategory(id) {
    if (!window.confirm('Delete this category?')) return;
    try {
      await api.delete(`/admin/categories/${id}`);
      flash('Category deleted');
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not delete category');
    }
  }

  return (
    <AdminGate>
      <div className="admin-shell">
        <div className="container">
          <div className="admin-top">
            <div>
              <div className="admin-badge">
                <svg className="admin-shield-mini blink" viewBox="0 0 64 64" aria-hidden="true">
                  <path fill="#2563eb" d="M32 4L10 12v16c0 14.5 9.4 28 22 32 12.6-4 22-17.5 22-32V12L32 4z" />
                  <path fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" d="M22 32l7 7 13-14" />
                </svg>
                Seller console · Single store
              </div>
              <h1 className="page-title" style={{ paddingTop: '0.6rem' }}>Swastik Handicrafts seller hub</h1>
              <p style={{ color: 'var(--muted)', marginTop: 0 }}>
                You are the only seller. Manage catalog, confirm payments, and update shipment tracking for customers.
              </p>
            </div>
            <div className="admin-top-actions">
              <Link to="/shop" className="btn btn-ghost">View storefront</Link>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
              >
                Logout
              </button>
            </div>
          </div>

          {stats && (
            <div className="admin-stats">
              <button type="button" className="admin-stat-card" onClick={() => setTab('orders')}>
                <strong>{stats.orders}</strong><span>Orders</span>
              </button>
              <button type="button" className="admin-stat-card" onClick={() => setTab('orders')}>
                <strong>{stats.awaitingPayment || 0}</strong><span>Awaiting payment</span>
              </button>
              <button type="button" className="admin-stat-card" onClick={() => setTab('orders')}>
                <strong>{stats.toShip || 0}</strong><span>Ready to ship</span>
              </button>
              <button type="button" className="admin-stat-card" onClick={() => setTab('products')}>
                <strong>{stats.products}</strong><span>Products</span>
              </button>
              <button type="button" className="admin-stat-card" onClick={() => setTab('categories')}>
                <strong>{stats.categories}</strong><span>Categories</span>
              </button>
              <button type="button" className="admin-stat-card" onClick={() => setTab('orders')}>
                <strong>{formatINR(stats.revenue)}</strong><span>Paid revenue</span>
              </button>
            </div>
          )}

          <div className="admin-tabs" role="tablist" aria-label="Seller sections">
            {[
              ['orders', 'Orders & shipping'],
              ['products', 'Add products'],
              ['categories', 'Categories'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={`admin-tab-btn ${tab === key ? 'active' : ''}`}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {message && <div className="alert alert-success">{message}</div>}
          {error && <div className="alert alert-error">{error}</div>}

          {tab === 'orders' && (
            <div className="admin-grid">
              <div className="panel admin-panel">
                <h3 style={{ marginTop: 0, color: 'var(--wine)' }}>All customer orders</h3>
                {orders.length === 0 ? (
                  <div className="empty">No orders yet.</div>
                ) : (
                  <div className="admin-order-list">
                    {orders.map((o) => (
                      <button
                        type="button"
                        key={o.id}
                        className={`admin-order-card ${selectedOrderId === o.id ? 'active' : ''}`}
                        onClick={() => setSelectedOrderId(o.id)}
                      >
                        <div className="admin-order-card-top">
                          <strong>{o.order_number}</strong>
                          <span className="status">{o.status}</span>
                        </div>
                        <div className="muted">{o.customer_name} · {formatINR(o.total)}</div>
                        <div className="muted">
                          Payment: {o.payment_status}
                          {o.tracking_number ? ` · AWB ${o.tracking_number}` : ''}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="panel admin-panel">
                {!selectedOrder ? (
                  <div className="empty">Select an order to confirm payment or add shipping tracking.</div>
                ) : (
                  <>
                    <h3 style={{ marginTop: 0, color: 'var(--wine)' }}>
                      Fulfill {selectedOrder.order_number}
                    </h3>
                    <p className="muted" style={{ marginTop: 0 }}>
                      {selectedOrder.customer_name} · {selectedOrder.customer_email}
                      {selectedOrder.customer_phone ? ` · ${selectedOrder.customer_phone}` : ''}
                    </p>

                    <div className="summary-row">
                      <span>Total</span>
                      <strong>{formatINR(selectedOrder.total)}</strong>
                    </div>
                    <div className="summary-row">
                      <span>Payment</span>
                      <span>{selectedOrder.payment_status}</span>
                    </div>
                    <div className="summary-row">
                      <span>Sold by</span>
                      <span>{selectedOrder.seller_name || 'Swastik Handicrafts'}</span>
                    </div>

                    <div style={{ margin: '1rem 0' }}>
                      {selectedOrder.payment_status !== 'paid' ? (
                        <button
                          type="button"
                          className="btn btn-admin"
                          disabled={busy}
                          onClick={() => confirmPayment(selectedOrder.id)}
                        >
                          Confirm payment
                        </button>
                      ) : (
                        <div className="alert alert-success" style={{ marginBottom: 0 }}>
                          Payment confirmed
                          {selectedOrder.payment_confirmed_at
                            ? ` · ${new Date(selectedOrder.payment_confirmed_at).toLocaleString('en-IN')}`
                            : ''}
                          {selectedOrder.razorpay_payment_id
                            ? ` · ${selectedOrder.razorpay_payment_id}`
                            : ''}
                        </div>
                      )}
                    </div>

                    <h4 style={{ color: 'var(--wine)' }}>Ship & track</h4>
                    <form className="form-grid" onSubmit={saveShipping}>
                      <label>
                        Tracking / AWB number
                        <input
                          value={shipForm.tracking_number}
                          onChange={(e) => setShipForm({ ...shipForm, tracking_number: e.target.value })}
                          placeholder="e.g. BB123456789IN"
                        />
                      </label>
                      <label>
                        Tracking URL (optional)
                        <input
                          value={shipForm.tracking_url}
                          onChange={(e) => setShipForm({ ...shipForm, tracking_url: e.target.value })}
                          placeholder="https://..."
                        />
                      </label>
                      <div className="form-grid two">
                        <label>
                          Courier
                          <input
                            value={shipForm.shipping_courier}
                            onChange={(e) => setShipForm({ ...shipForm, shipping_courier: e.target.value })}
                            placeholder="Delhivery / BlueDart / India Post"
                          />
                        </label>
                        <label>
                          ETA (days)
                          <input
                            type="number"
                            min="1"
                            value={shipForm.shipping_eta_days}
                            onChange={(e) => setShipForm({ ...shipForm, shipping_eta_days: e.target.value })}
                          />
                        </label>
                      </div>
                      <label>
                        Status
                        <select
                          value={shipForm.status}
                          onChange={(e) => setShipForm({ ...shipForm, status: e.target.value })}
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Shipping notes (visible to customer)
                        <textarea
                          rows={2}
                          value={shipForm.shipping_notes}
                          onChange={(e) => setShipForm({ ...shipForm, shipping_notes: e.target.value })}
                          placeholder="Out for delivery / left with security..."
                        />
                      </label>
                      <button className="btn btn-admin" type="submit" disabled={busy}>
                        Save shipping details
                      </button>
                    </form>

                    <div style={{ marginTop: '1.25rem' }}>
                      <h4 style={{ color: 'var(--wine)', marginBottom: '0.5rem' }}>Customer tracking preview</h4>
                      <ol className="track-timeline">
                        {buildTimeline(selectedOrder).map((step) => (
                          <li key={step.label} className={`${step.done ? 'done' : ''} ${step.bad ? 'bad' : ''}`}>
                            <strong>{step.label}</strong>
                            {step.detail && <div className="muted">{step.detail}</div>}
                            {step.at && (
                              <div className="muted">{new Date(step.at).toLocaleString('en-IN')}</div>
                            )}
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div style={{ marginTop: '1rem' }}>
                      <label className="muted">Quick status</label>
                      <select
                        value={selectedOrder.status}
                        onChange={(e) => updateOrderStatus(selectedOrder.id, e.target.value)}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    {selectedOrder.items?.length > 0 && (
                      <div style={{ marginTop: '1rem' }}>
                        <h4 style={{ color: 'var(--wine)' }}>Items</h4>
                        {selectedOrder.items.map((item) => (
                          <div className="summary-row" key={item.id}>
                            <span>{item.product_name} × {item.quantity}</span>
                            <span>{formatINR(item.unit_price * item.quantity)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {tab === 'products' && (
            <div className="admin-grid">
              <div className="admin-product-forms">
                <div className="panel admin-panel form-grid">
                  <h3 style={{ marginTop: 0, color: 'var(--wine)' }}>Bulk upload via CSV</h3>
                  <p className="muted" style={{ marginTop: 0 }}>
                    Import many products at once. Include at least one image URL per row and set
                    <code> primary_image_url</code>. Separate multiple URLs with <code>|</code>.
                  </p>
                  <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-ghost" onClick={downloadCsvTemplate}>
                      Download CSV template
                    </button>
                    <label className="btn btn-admin" style={{ cursor: csvImporting ? 'wait' : 'pointer' }}>
                      {csvImporting ? 'Importing…' : 'Upload CSV file'}
                      <input
                        type="file"
                        accept=".csv,text/csv"
                        hidden
                        disabled={csvImporting}
                        onChange={(e) => {
                          importCsvFile(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  {csvResult && (
                    <div className={`alert ${csvResult.errorCount ? 'alert-info' : 'alert-success'}`} style={{ marginBottom: 0 }}>
                      Created {csvResult.createdCount} product(s)
                      {csvResult.errorCount ? ` · ${csvResult.errorCount} row error(s)` : ''}
                      {csvResult.errors?.length > 0 && (
                        <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.1rem' }}>
                          {csvResult.errors.slice(0, 8).map((err) => (
                            <li key={`${err.row}-${err.error}`}>
                              Row {err.row}{err.name ? ` (${err.name})` : ''}: {err.error}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

              <form className="panel admin-panel form-grid" onSubmit={saveProduct}>
                <h3 style={{ marginTop: 0, color: 'var(--wine)' }}>
                  {editingId ? 'Edit product' : 'Add product to store'}
                </h3>
                <p className="muted" style={{ marginTop: 0 }}>
                  Listed products are sold only by Swastik Handicrafts (single seller).
                </p>
                <label>
                  Name
                  <input required value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
                </label>
                <label>
                  Description
                  <textarea required rows={3} value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} />
                </label>
                <div className="form-grid two">
                  <label>
                    Price (₹)
                    <input required type="number" min="1" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} />
                  </label>
                  <label>
                    MRP (₹)
                    <input type="number" min="1" value={productForm.mrp} onChange={(e) => setProductForm({ ...productForm, mrp: e.target.value })} />
                  </label>
                </div>
                <label>
                  Category
                  <select
                    required
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  >
                    <option value="">Select category</option>
                    {categoryOptions.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>

                <div className="media-upload-box">
                  <strong>Product media (multiple)</strong>
                  <p className="muted" style={{ margin: '0.35rem 0 0.75rem' }}>
                    Upload several images/videos from your device, or add URLs. <b>One image must be primary</b>.
                  </p>

                  <div className="form-grid two">
                    <label>
                      Upload images
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                          uploadFiles(e.target.files, 'image');
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <label>
                      Upload videos
                      <input
                        type="file"
                        accept="video/*"
                        multiple
                        onChange={(e) => {
                          uploadFiles(e.target.files, 'video');
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  <div className="form-grid two" style={{ alignItems: 'end' }}>
                    <label>
                      Media type
                      <select
                        value={urlDraft.type}
                        onChange={(e) => setUrlDraft({ ...urlDraft, type: e.target.value })}
                      >
                        <option value="image">Image URL</option>
                        <option value="video">Video URL</option>
                      </select>
                    </label>
                    <label>
                      Optional URL
                      <input
                        value={urlDraft.url}
                        onChange={(e) => setUrlDraft({ ...urlDraft, url: e.target.value })}
                        placeholder="https://..."
                      />
                    </label>
                  </div>
                  <button type="button" className="btn btn-ghost" onClick={addMediaUrl}>
                    Add URL to gallery
                  </button>

                  {mediaItems.length === 0 ? (
                    <div className="alert alert-info" style={{ marginBottom: 0 }}>
                      No media yet — add at least one image and mark it as primary.
                    </div>
                  ) : (
                    <div className="media-gallery-grid">
                      {mediaItems.map((item) => (
                        <div
                          key={item.key}
                          className={`media-gallery-card ${item.is_primary ? 'is-primary' : ''}`}
                        >
                          {item.type === 'image' ? (
                            <img src={item.preview || item.url} alt="" />
                          ) : (
                            <video src={item.preview || item.url} muted />
                          )}
                          <div className="media-gallery-meta">
                            <span className="status">{item.type}{item.is_primary ? ' · primary' : ''}</span>
                            <div className="admin-row-actions" style={{ flexDirection: 'row' }}>
                              {item.type === 'image' && !item.is_primary && (
                                <button type="button" className="btn btn-ghost" onClick={() => setPrimaryImage(item.key)}>
                                  Set primary
                                </button>
                              )}
                              <button type="button" className="btn btn-ghost" onClick={() => removeMedia(item.key)}>
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="form-grid two">
                  <label>
                    Weight (g)
                    <input type="number" min="1" value={productForm.weight_grams} onChange={(e) => setProductForm({ ...productForm, weight_grams: e.target.value })} />
                  </label>
                  <label>
                    Stock
                    <input type="number" min="0" value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })} />
                  </label>
                </div>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <button className="btn btn-admin" type="submit" disabled={busy || uploadingMedia}>
                    {busy || uploadingMedia
                      ? 'Saving…'
                      : editingId
                        ? 'Update product'
                        : 'Publish product'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        setEditingId(null);
                        setMediaItems([]);
                        setProductForm({ ...EMPTY_PRODUCT, category: categoryOptions[0] || '' });
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
              </div>

              <div className="panel admin-panel">
                <h3 style={{ marginTop: 0, color: 'var(--wine)' }}>Store catalog ({products.length})</h3>
                <div className="admin-product-list">
                  {products.map((p) => (
                    <div className="admin-product-row" key={p.id}>
                      {p.image_url ? (
                        <img src={p.image_url} alt="" />
                      ) : (
                        <div className="media-fallback-thumb">{p.name.slice(0, 1)}</div>
                      )}
                      <div>
                        <strong>{p.name}</strong>
                        <div className="muted">
                          {p.category} · stock {p.stock}
                          {p.images?.length ? ` · ${p.images.length} image(s)` : ''}
                          {p.videos?.length ? ` · ${p.videos.length} video(s)` : ''}
                        </div>
                        <div>{formatINR(p.price)}</div>
                      </div>
                      <div className="admin-row-actions">
                        <button type="button" className="btn btn-ghost" onClick={() => editProduct(p)}>Edit</button>
                        <button type="button" className="btn btn-ghost" onClick={() => deleteProduct(p.id)}>Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <div className="admin-grid">
              <form className="panel admin-panel form-grid" onSubmit={saveCategory}>
                <h3 style={{ marginTop: 0, color: 'var(--wine)' }}>Add category</h3>
                <p className="muted" style={{ marginTop: 0 }}>
                  Match the Swastik Handicrafts product families (Swami Samarth, Ganesh, Shivaji, etc.).
                </p>
                <label>
                  Name
                  <input required value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} />
                </label>
                <label>
                  Description
                  <input value={categoryForm.description} onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })} />
                </label>
                <button className="btn btn-admin" type="submit" disabled={busy}>Create category</button>
              </form>

              <div className="panel admin-panel">
                <h3 style={{ marginTop: 0, color: 'var(--wine)' }}>Categories</h3>
                {categories.map((c) => (
                  <div className="admin-product-row" key={c.id} style={{ gridTemplateColumns: '1fr auto' }}>
                    <div>
                      <strong>{c.name}</strong>
                      <div className="muted">{c.description || 'No description'} · {c.product_count} products</div>
                    </div>
                    <button type="button" className="btn btn-ghost" onClick={() => deleteCategory(c.id)}>Delete</button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminGate>
  );
}
