import { useState, useEffect } from 'react';

export default function ProductModal({ product, onSave, onClose }) {
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: '',
    price: '',
    unit: 'pcs',
    currentStock: '',
    lowStockThreshold: '10',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || '',
        sku: product.sku || '',
        category: product.category || '',
        price: String(product.price || ''),
        unit: product.unit || 'pcs',
        currentStock: String(product.currentStock || ''),
        lowStockThreshold: String(product.lowStockThreshold || '10'),
      });
    }
  }, [product]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Product name is required.');
      return;
    }
    if (!formData.sku.trim()) {
      setError('SKU is required.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        name: formData.name.trim(),
        sku: formData.sku.trim(),
        category: formData.category.trim(),
        price: parseFloat(formData.price) || 0,
        unit: formData.unit,
        currentStock: parseInt(formData.currentStock) || 0,
        lowStockThreshold: parseInt(formData.lowStockThreshold) || 10,
      });
    } catch (err) {
      setError(err.message || 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{product ? 'Edit Product' : 'Add Product'}</h2>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert alert-danger">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="product-name">Product Name *</label>
              <input
                id="product-name"
                name="name"
                type="text"
                className="form-input"
                placeholder="e.g. Widget Pro"
                value={formData.name}
                onChange={handleChange}
                required
                autoFocus
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="product-sku">SKU *</label>
                <input
                  id="product-sku"
                  name="sku"
                  type="text"
                  className="form-input"
                  placeholder="e.g. WDG-001"
                  value={formData.sku}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="product-category">Category</label>
                <input
                  id="product-category"
                  name="category"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Electronics"
                  value={formData.category}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="product-price">Price ($)</label>
                <input
                  id="product-price"
                  name="price"
                  type="number"
                  step="0.01"
                  min="0"
                  className="form-input"
                  placeholder="0.00"
                  value={formData.price}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="product-unit">Unit</label>
                <select
                  id="product-unit"
                  name="unit"
                  className="form-select"
                  value={formData.unit}
                  onChange={handleChange}
                >
                  <option value="pcs">Pieces</option>
                  <option value="kg">Kilograms</option>
                  <option value="lbs">Pounds</option>
                  <option value="liters">Liters</option>
                  <option value="boxes">Boxes</option>
                  <option value="packs">Packs</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="product-stock">Current Stock</label>
                <input
                  id="product-stock"
                  name="currentStock"
                  type="number"
                  min="0"
                  className="form-input"
                  placeholder="0"
                  value={formData.currentStock}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="product-threshold">Low-Stock Threshold</label>
                <input
                  id="product-threshold"
                  name="lowStockThreshold"
                  type="number"
                  min="0"
                  className="form-input"
                  placeholder="10"
                  value={formData.lowStockThreshold}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving} id="save-product-btn">
              {saving ? (
                <><span className="spinner"></span> Saving...</>
              ) : (
                product ? 'Save Changes' : 'Add Product'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
