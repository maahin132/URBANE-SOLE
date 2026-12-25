import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import api, { extractErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatPrice } from '../../utils/format';

const EMPTY_FORM = {
  name: '',
  sku: '',
  category_id: '',
  brand_id: '',
  gender: 'unisex',
  short_description: '',
  description: '',
  price: '',
  discount_percent: '0',
  material: '',
  sole_material: '',
  closure_type: '',
  weight_grams: '',
  care_instructions: '',
  is_featured: false,
  is_new_arrival: true,
  is_best_seller: false,
  is_trending: false,
  is_published: true,
};

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [files, setFiles] = useState([]);
  const [variantForm, setVariantForm] = useState({ size_id: '', color_name: '', color_hex: '#161614', stock: 10 });
  const [newCat, setNewCat] = useState('');
  const [newBrand, setNewBrand] = useState('');

  const loadAll = useCallback(async () => {
    const [p, c, b, s] = await Promise.all([
      api.get('/admin/products/', { params: search ? { search } : {} }),
      api.get('/admin/categories/'),
      api.get('/admin/brands/'),
      api.get('/admin/sizes/'),
    ]);
    setProducts(p.data);
    setCategories(c.data);
    setBrands(b.data);
    setSizes(s.data);
  }, [search]);

  useEffect(() => {
    loadAll().catch(() => {});
  }, [loadAll]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, category_id: categories[0]?.id || '', brand_id: brands[0]?.id || '' });
    setFiles([]);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name,
      sku: p.sku,
      category_id: p.category?.id || '',
      brand_id: p.brand?.id || '',
      gender: p.gender,
      short_description: p.short_description || '',
      description: p.description || '',
      price: p.price,
      discount_percent: p.discount_percent,
      material: p.material || '',
      sole_material: p.sole_material || '',
      closure_type: p.closure_type || '',
      weight_grams: p.weight_grams || '',
      care_instructions: p.care_instructions || '',
      is_featured: p.is_featured,
      is_new_arrival: p.is_new_arrival,
      is_best_seller: p.is_best_seller,
      is_trending: p.is_trending,
      is_published: p.is_published,
    });
    setFiles([]);
    setVariantForm({ size_id: sizes[0]?.id || '', color_name: p.variants?.[0]?.color_name || 'Black', color_hex: p.variants?.[0]?.color_hex || '#161614', stock: 10 });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    Array.from(files).forEach((f) => fd.append('images', f));

    try {
      if (editing) {
        await api.patch(`/admin/products/${editing.id}/`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        showToast('Product updated');
      } else {
        await api.post('/admin/products/', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        showToast('Product created');
      }
      setModalOpen(false);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product permanently?')) return;
    try {
      await api.delete(`/admin/products/${id}/`);
      showToast('Product deleted');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleTogglePublish = async (p) => {
    await api.patch(`/admin/products/${p.id}/`, { is_published: !p.is_published });
    loadAll();
  };

  const handleAddVariant = async () => {
    if (!editing || !variantForm.size_id || !variantForm.color_name.trim()) return;
    try {
      const res = await api.post(`/admin/products/${editing.id}/variants/`, variantForm);
      setEditing(res.data);
      loadAll();
      showToast('Variant added');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteImage = async (imgId) => {
    await api.delete(`/admin/product-images/${imgId}/`);
    const res = await api.get(`/admin/products/${editing.id}/`);
    setEditing(res.data);
    loadAll();
  };

  const handleQuickCategory = async () => {
    if (!newCat.trim()) return;
    await api.post('/admin/categories/', { name: newCat.trim() });
    setNewCat('');
    loadAll();
    showToast('Category added');
  };

  const handleQuickBrand = async () => {
    if (!newBrand.trim()) return;
    await api.post('/admin/brands/', { name: newBrand.trim() });
    setNewBrand('');
    loadAll();
    showToast('Brand added');
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22 }}>Product Management</h1>
          <p className="text-caption">{products.length} footwear listings</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <input className="form-input" style={{ width: 220, height: 36 }} placeholder="Search name or SKU..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}><Plus size={15} /> Add Shoe</button>
        </div>
      </div>

      {/* Quick Category & Brand add */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14, marginBottom: 18 }}>
        <div className="card" style={{ padding: 14, display: 'flex', gap: 8, alignItems: 'center' }}>
          <input className="form-input" style={{ height: 34, fontSize: 13 }} placeholder="New category name..." value={newCat} onChange={(e) => setNewCat(e.target.value)} />
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleQuickCategory}>Add Category</button>
        </div>
        <div className="card" style={{ padding: 14, display: 'flex', gap: 8, alignItems: 'center' }}>
          <input className="form-input" style={{ height: 34, fontSize: 13 }} placeholder="New brand name..." value={newBrand} onChange={(e) => setNewBrand(e.target.value)} />
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleQuickBrand}>Add Brand</button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Product</th><th>Category</th><th>Brand</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {p.primary_image && <img src={p.primary_image} alt={p.name} style={{ width: 42, height: 42, borderRadius: 4, objectFit: 'cover', border: '1px solid var(--border)' }} />}
                      <div>
                        <strong>{p.name}</strong>
                        <div className="text-caption">{p.sku}</div>
                      </div>
                    </div>
                  </td>
                  <td>{p.category?.name}</td>
                  <td>{p.brand?.name}</td>
                  <td>
                    <strong>{formatPrice(p.sale_price)}</strong>
                    {Number(p.discount_percent) > 0 && <div className="text-caption">−{Math.round(Number(p.discount_percent))}%</div>}
                  </td>
                  <td>{p.total_stock}</td>
                  <td>
                    <button
                      type="button"
                      className={`badge ${p.is_published ? 'badge-success' : 'badge-muted'}`}
                      style={{ border: 'none', cursor: 'pointer' }}
                      onClick={() => handleTogglePublish(p)}
                    >
                      {p.is_published ? 'Published' : 'Draft'}
                    </button>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="icon-btn" onClick={() => openEdit(p)} aria-label="Edit"><Pencil size={15} /></button>
                      <button type="button" className="icon-btn" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(p.id)} aria-label="Delete"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="overlay" onClick={() => setModalOpen(false)}>
          <div className="modal-card" style={{ width: 'min(760px, 100%)' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3>{editing ? `Edit: ${editing.name}` : 'Add New Shoe'}</h3>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}><X size={18} /></button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-row">
                <div className="form-group"><label className="form-label">Product Name</label><input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">SKU</label><input className="form-input" required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></div>
              </div>
              <div className="form-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-select" required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Brand</label>
                  <select className="form-select" required value={form.brand_id} onChange={(e) => setForm({ ...form, brand_id: e.target.value })}>
                    {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select className="form-select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                    <option value="unisex">Unisex</option>
                    <option value="men">Men</option>
                    <option value="women">Women</option>
                  </select>
                </div>
              </div>
              <div className="form-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <div className="form-group"><label className="form-label">Price (₹)</label><input type="number" step="0.01" className="form-input" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Discount (%)</label><input type="number" step="0.01" className="form-input" value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Weight (g)</label><input type="number" className="form-input" value={form.weight_grams} onChange={(e) => setForm({ ...form, weight_grams: e.target.value })} /></div>
              </div>
              <div className="form-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <div className="form-group"><label className="form-label">Material</label><input className="form-input" value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Sole Material</label><input className="form-input" value={form.sole_material} onChange={(e) => setForm({ ...form, sole_material: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Closure</label><input className="form-input" value={form.closure_type} onChange={(e) => setForm({ ...form, closure_type: e.target.value })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Short Description</label><input className="form-input" value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} /></div>
              <div className="form-group"><label className="form-label">Full Description</label><textarea className="form-textarea" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>

              <div className="form-group">
                <label className="form-label">Upload Product Images (multiple allowed)</label>
                <input type="file" multiple accept="image/*" onChange={(e) => setFiles(e.target.files)} />
              </div>

              {editing?.images?.length > 0 && (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {editing.images.map((img) => (
                    <div key={img.id} style={{ position: 'relative' }}>
                      <img src={img.image} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--border)' }} />
                      <button type="button" onClick={() => handleDeleteImage(img.id)} style={{ position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: '50%', border: 'none', background: 'var(--danger)', color: '#fff', fontSize: 11 }}>×</button>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                {[
                  ['is_published', 'Published'],
                  ['is_featured', 'Featured'],
                  ['is_new_arrival', 'New Arrival'],
                  ['is_best_seller', 'Best Seller'],
                  ['is_trending', 'Trending'],
                ].map(([key, label]) => (
                  <label key={key} className="filter-option">
                    <input type="checkbox" checked={Boolean(form[key])} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editing ? 'Save Changes' : 'Create Product'}</button>
              </div>
            </form>

            {editing && (
              <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
                <h4 style={{ fontSize: 14, marginBottom: 10 }}>Manage Size & Color Variants</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 70px 80px auto', gap: 8, alignItems: 'center', marginBottom: 12 }}>
                  <select className="form-select" style={{ height: 34 }} value={variantForm.size_id} onChange={(e) => setVariantForm({ ...variantForm, size_id: Number(e.target.value) })}>
                    {sizes.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                  <input className="form-input" style={{ height: 34 }} placeholder="Color name" value={variantForm.color_name} onChange={(e) => setVariantForm({ ...variantForm, color_name: e.target.value })} />
                  <input type="color" style={{ width: '100%', height: 34, padding: 2 }} value={variantForm.color_hex} onChange={(e) => setVariantForm({ ...variantForm, color_hex: e.target.value })} />
                  <input type="number" className="form-input" style={{ height: 34 }} placeholder="Stock" value={variantForm.stock} onChange={(e) => setVariantForm({ ...variantForm, stock: Number(e.target.value) })} />
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddVariant}>Add</button>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {(editing.variants || []).map((v) => (
                    <span key={v.id} className="badge badge-muted">{v.color_name} · {v.size.label} ({v.stock})</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
