import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import {
  getProduct, updateProduct,
  addStockMovement, subscribeStockMovements,
} from '../services/firestore';
import { formatCurrency } from '../utils/currencyFormatter';
import './ProductDetailPage.css';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeStore, userRole, currency } = useStore();
  const { currentUser } = useAuth();

  const [product, setProduct] = useState(null);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);

  // Stock adjustment form
  const [adjustType, setAdjustType] = useState('stock-in');
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjusting, setAdjusting] = useState(false);

  // Editing
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});

  // Load product
  useEffect(() => {
    async function load() {
      const p = await getProduct(id);
      setProduct(p);
      setEditData(p || {});
      setLoading(false);
    }
    load();
  }, [id]);

  // Subscribe to movements
  useEffect(() => {
    if (!activeStore) return;
    const unsub = subscribeStockMovements(activeStore.id, id, 30, setMovements);
    return unsub;
  }, [activeStore, id]);

  const handleStockAdjust = async (e) => {
    e.preventDefault();
    const qty = parseInt(adjustQty);
    if (!qty || qty <= 0) return;

    setAdjusting(true);
    try {
      await addStockMovement(activeStore.id, {
        productId: id,
        userId: currentUser.uid,
        type: adjustType,
        quantity: qty,
        reason: adjustReason || (adjustType === 'stock-in' ? 'Restocked' : 'Sold/Used'),
      });

      // Update product stock locally (Cloud Function would do this in production)
      const newStock = adjustType === 'stock-in'
        ? (product.currentStock || 0) + qty
        : Math.max(0, (product.currentStock || 0) - qty);

      await updateProduct(id, {
        currentStock: newStock,
        isLowStock: newStock <= (product.lowStockThreshold || 10),
      });

      setProduct((prev) => ({ ...prev, currentStock: newStock, isLowStock: newStock <= (prev.lowStockThreshold || 10) }));
      setAdjustQty('');
      setAdjustReason('');
    } catch (err) {
      console.error('Stock adjustment failed:', err);
    } finally {
      setAdjusting(false);
    }
  };

  const handleSaveEdit = async () => {
    await updateProduct(id, {
      name: editData.name,
      sku: editData.sku,
      category: editData.category,
      price: parseFloat(editData.price) || 0,
      unit: editData.unit,
      lowStockThreshold: parseInt(editData.lowStockThreshold) || 10,
    });
    setProduct((prev) => ({ ...prev, ...editData }));
    setIsEditing(false);
  };

  const canEdit = userRole === 'owner' || userRole === 'admin';

  if (loading) {
    return <div className="loading-page"><div className="spinner"></div></div>;
  }

  if (!product) {
    return (
      <div className="page-content">
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">❓</div>
            <p>Product not found.</p>
            <Link to="/products" className="btn btn-primary mt-4">Back to Products</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content">
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link to="/products">Products</Link>
        <span className="breadcrumb-sep">›</span>
        <span>{product.name}</span>
      </div>

      <div className="detail-grid">
        {/* Product Info Card */}
        <div className="card detail-info-card">
          <div className="detail-info-header">
            <h2>{isEditing ? 'Edit Product' : product.name}</h2>
            {canEdit && !isEditing && (
              <button className="btn btn-ghost btn-sm" onClick={() => setIsEditing(true)}>✏️ Edit</button>
            )}
          </div>

          {isEditing ? (
            <div className="detail-edit-form">
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  className="form-input"
                  value={editData.name || ''}
                  onChange={(e) => setEditData((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">SKU</label>
                  <input
                    className="form-input"
                    value={editData.sku || ''}
                    onChange={(e) => setEditData((p) => ({ ...p, sku: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input
                    className="form-input"
                    value={editData.category || ''}
                    onChange={(e) => setEditData((p) => ({ ...p, category: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Price</label>
                  <input
                    className="form-input"
                    type="number"
                    step="0.01"
                    value={editData.price || ''}
                    onChange={(e) => setEditData((p) => ({ ...p, price: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Threshold</label>
                  <input
                    className="form-input"
                    type="number"
                    value={editData.lowStockThreshold || ''}
                    onChange={(e) => setEditData((p) => ({ ...p, lowStockThreshold: e.target.value }))}
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-4">
                <button className="btn btn-primary" onClick={handleSaveEdit}>Save</button>
                <button className="btn btn-secondary" onClick={() => { setIsEditing(false); setEditData(product); }}>Cancel</button>
              </div>
            </div>
          ) : (
            <div className="detail-info-grid">
              <div className="detail-field">
                <span className="detail-label">SKU</span>
                <code className="product-sku">{product.sku}</code>
              </div>
              <div className="detail-field">
                <span className="detail-label">Category</span>
                <span>{product.category || '—'}</span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Price</span>
                <span>{formatCurrency(product.price || 0, currency)}</span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Unit</span>
                <span>{product.unit || 'pcs'}</span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Current Stock</span>
                <span className={`stock-value ${product.isLowStock ? 'stock-low' : ''}`}>
                  {product.currentStock}
                </span>
              </div>
              <div className="detail-field">
                <span className="detail-label">Status</span>
                {product.isLowStock ? (
                  <span className="badge badge-warning">Low Stock</span>
                ) : (
                  <span className="badge badge-success">In Stock</span>
                )}
              </div>
              <div className="detail-field">
                <span className="detail-label">Threshold</span>
                <span>{product.lowStockThreshold || 10}</span>
              </div>
            </div>
          )}
        </div>

        {/* Stock Adjustment Card */}
        <div className="card detail-adjust-card">
          <h3 className="mb-4">Adjust Stock</h3>
          <form onSubmit={handleStockAdjust} className="adjust-form">
            <div className="adjust-type-toggle">
              <button
                type="button"
                className={`adjust-type-btn ${adjustType === 'stock-in' ? 'adjust-type-active adjust-type-in' : ''}`}
                onClick={() => setAdjustType('stock-in')}
              >
                📥 Stock In
              </button>
              <button
                type="button"
                className={`adjust-type-btn ${adjustType === 'stock-out' ? 'adjust-type-active adjust-type-out' : ''}`}
                onClick={() => setAdjustType('stock-out')}
              >
                📤 Stock Out
              </button>
            </div>

            <div className="form-group">
              <label className="form-label">Quantity</label>
              <input
                type="number"
                min="1"
                className="form-input"
                placeholder="Enter quantity"
                value={adjustQty}
                onChange={(e) => setAdjustQty(e.target.value)}
                required
                id="adjust-qty"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Reason / Note</label>
              <input
                type="text"
                className="form-input"
                placeholder={adjustType === 'stock-in' ? 'e.g. Supplier delivery' : 'e.g. Sold to customer'}
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                id="adjust-reason"
              />
            </div>

            <button
              type="submit"
              className={`btn w-full ${adjustType === 'stock-in' ? 'btn-primary' : 'btn-danger'}`}
              disabled={adjusting || !adjustQty}
              id="adjust-submit"
            >
              {adjusting ? (
                <><span className="spinner"></span> Processing...</>
              ) : (
                adjustType === 'stock-in' ? '📥 Add Stock' : '📤 Remove Stock'
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Movement History */}
      <div className="card">
        <h3 className="mb-4">Stock Movement History</h3>
        {movements.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <p>No stock movements yet.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table" id="movements-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Quantity</th>
                  <th>Reason</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <span className={`badge ${m.type === 'stock-in' ? 'badge-success' : 'badge-danger'}`}>
                        {m.type === 'stock-in' ? '📥 In' : '📤 Out'}
                      </span>
                    </td>
                    <td className={m.type === 'stock-in' ? 'text-success' : 'text-danger'}>
                      {m.type === 'stock-in' ? '+' : '-'}{m.quantity}
                    </td>
                    <td>{m.reason || '—'}</td>
                    <td className="text-muted text-sm">
                      {m.createdAt?.toDate?.()
                        ? m.createdAt.toDate().toLocaleString()
                        : 'Just now'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
