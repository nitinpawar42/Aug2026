import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { formatINR } from '../components/ProductCard';
import { useAuth } from '../context/StoreContext';

const EMPTY_PRODUCT = {
  name: '',
  description: '',
  price: '',
  mrp: '',
  category: '',
  image_url: '',
  weight_grams: 500,
  stock: 50,
  rating: 4.5,
};

const ORDER_STATUSES = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];

function AdminGate({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="container empty">Loading…</div>;
  if (!user) return <Navigate to="/login?redirect=/admin" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export default function Admin() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('orders');
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [editingId, setEditingId] = useState(null);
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
    loadAll().catch((err) => setError(err.response?.data?.error || 'Failed to load admin data'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categoryOptions = useMemo(() => categories.map((c) => c.name), [categories]);

  function flash(msg) {
    setMessage(msg);
    setError('');
    setTimeout(() => setMessage(''), 2500);
  }

  async function saveProduct(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = {
        ...productForm,
        price: Number(productForm.price),
        mrp: Number(productForm.mrp || productForm.price),
        weight_grams: Number(productForm.weight_grams),
        stock: Number(productForm.stock),
        rating: Number(productForm.rating),
      };
      if (editingId) {
        await api.put(`/admin/products/${editingId}`, payload);
        flash('Product updated');
      } else {
        await api.post('/admin/products', payload);
        flash('Product added');
      }
      setProductForm({
        ...EMPTY_PRODUCT,
        category: categoryOptions[0] || '',
      });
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
      image_url: p.image_url,
      weight_grams: p.weight_grams,
      stock: p.stock,
      rating: p.rating,
    });
    setTab('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteProduct(id) {
    if (!window.confirm('Delete this product?')) return;
    await api.delete(`/admin/products/${id}`);
    flash('Product deleted');
    await loadAll();
  }

  async function updateOrderStatus(id, status) {
    await api.patch(`/admin/orders/${id}/status`, { status });
    flash(`Order marked ${status}`);
    await loadAll();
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
                Admin console
              </div>
              <h1 className="page-title" style={{ paddingTop: '0.6rem' }}>BharatBazaar control</h1>
              <p style={{ color: 'var(--muted)', marginTop: 0 }}>Signed in as {user?.name} ({user?.email})</p>
            </div>
            <div className="admin-top-actions">
              <Link to="/shop" className="btn btn-ghost">View store</Link>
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
              <div><strong>{stats.orders}</strong><span>Orders</span></div>
              <div><strong>{stats.products}</strong><span>Products</span></div>
              <div><strong>{stats.categories}</strong><span>Categories</span></div>
              <div><strong>{formatINR(stats.revenue)}</strong><span>Paid revenue</span></div>
            </div>
          )}

          <div className="admin-tabs">
            {[
              ['orders', 'Orders'],
              ['products', 'Products'],
              ['categories', 'Categories'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`chip ${tab === key ? 'active' : ''}`}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {message && <div className="alert alert-success">{message}</div>}
          {error && <div className="alert alert-error">{error}</div>}

          {tab === 'orders' && (
            <div className="panel admin-panel">
              <h3 style={{ marginTop: 0, color: 'var(--forest)' }}>All orders</h3>
              {orders.length === 0 ? (
                <div className="empty">No orders yet.</div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Customer</th>
                        <th>Total</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th>Placed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td>
                            <strong>{o.order_number}</strong>
                            <div className="muted">{o.shipping_courier}</div>
                          </td>
                          <td>
                            {o.customer_name}
                            <div className="muted">{o.customer_email}</div>
                          </td>
                          <td>{formatINR(o.total)}</td>
                          <td>{o.payment_status}</td>
                          <td>
                            <select
                              value={o.status}
                              onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                            >
                              {ORDER_STATUSES.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </td>
                          <td>{new Date(o.created_at).toLocaleString('en-IN')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'products' && (
            <div className="admin-grid">
              <form className="panel admin-panel form-grid" onSubmit={saveProduct}>
                <h3 style={{ marginTop: 0, color: 'var(--forest)' }}>
                  {editingId ? 'Edit product' : 'Add product'}
                </h3>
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
                <label>
                  Image URL
                  <input required value={productForm.image_url} onChange={(e) => setProductForm({ ...productForm, image_url: e.target.value })} placeholder="https://..." />
                </label>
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
                  <button className="btn btn-admin" type="submit" disabled={busy}>
                    {editingId ? 'Update product' : 'Add product'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        setEditingId(null);
                        setProductForm({ ...EMPTY_PRODUCT, category: categoryOptions[0] || '' });
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="panel admin-panel">
                <h3 style={{ marginTop: 0, color: 'var(--forest)' }}>Catalog ({products.length})</h3>
                <div className="admin-product-list">
                  {products.map((p) => (
                    <div className="admin-product-row" key={p.id}>
                      <img src={p.image_url} alt="" />
                      <div>
                        <strong>{p.name}</strong>
                        <div className="muted">{p.category} · stock {p.stock}</div>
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
                <h3 style={{ marginTop: 0, color: 'var(--forest)' }}>Add category</h3>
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
                <h3 style={{ marginTop: 0, color: 'var(--forest)' }}>Categories</h3>
                {categories.map((c) => (
                  <div className="admin-product-row" key={c.id}>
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
