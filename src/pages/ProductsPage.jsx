import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { subscribeProducts, addProduct, updateProduct, deleteProduct } from '../services/firestore';
import ProductModal from '../components/common/ProductModal';
import ConfirmModal from '../components/common/ConfirmModal';
import { formatCurrency } from '../utils/currencyFormatter';
import './ProductsPage.css';

export default function ProductsPage() {
  const { activeStore, userRole, currency } = useStore();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeStore) return;
    const unsub = subscribeProducts(activeStore.id, (data) => {
      setProducts(data);
      setLoading(false);
    });
    return unsub;
  }, [activeStore]);

  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))];

  const filtered = products.filter((p) => {
    const matchSearch =
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.sku?.toLowerCase().includes(search.toLowerCase());
    const matchCategory = !categoryFilter || p.category === categoryFilter;
    const matchStock =
      stockFilter === 'all' ||
      (stockFilter === 'low' && p.isLowStock) ||
      (stockFilter === 'ok' && !p.isLowStock);
    return matchSearch && matchCategory && matchStock;
  });

  const handleSave = async (data) => {
    if (editingProduct) {
      await updateProduct(editingProduct.id, data);
    } else {
      await addProduct(activeStore.id, data);
    }
    setShowModal(false);
    setEditingProduct(null);
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setShowModal(true);
  };

  const handleDelete = async () => {
    if (deleteTarget) {
      await deleteProduct(deleteTarget.id);
      setDeleteTarget(null);
    }
  };

  const canDelete = userRole === 'owner' || userRole === 'admin';

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Products</h1>
        <button
          className="btn btn-primary"
          onClick={() => { setEditingProduct(null); setShowModal(true); }}
          id="add-product-btn"
        >
          + Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="products-filters">
        <div className="filter-search">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="form-input search-input"
            placeholder="Search by name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            id="product-search"
          />
        </div>
        <select
          className="form-select filter-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          id="category-filter"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          className="form-select filter-select"
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value)}
          id="stock-filter"
        >
          <option value="all">All Stock</option>
          <option value="low">Low Stock</option>
          <option value="ok">In Stock</option>
        </select>
      </div>

      {/* Products Table */}
      {loading ? (
        <div className="loading-page"><div className="spinner"></div></div>
      ) : filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">📦</div>
            <p>{products.length === 0
              ? 'No products yet. Click "Add Product" to create your first product.'
              : 'No products match your filters.'
            }</p>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table" id="products-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((product) => (
                <tr key={product.id}>
                  <td>
                    <div className="product-name-cell">
                      {product.imageUrl && (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="product-thumb"
                        />
                      )}
                      <Link to={`/products/${product.id}`} className="product-name">{product.name}</Link>
                    </div>
                  </td>
                  <td><code className="product-sku">{product.sku}</code></td>
                  <td>{product.category || '—'}</td>
                  <td>{formatCurrency(product.price || 0, currency)}</td>
                  <td>
                    <span className={`stock-count ${product.isLowStock ? 'stock-low' : ''}`}>
                      {product.currentStock}
                    </span>
                    {product.unit && <span className="stock-unit"> {product.unit}</span>}
                  </td>
                  <td>
                    {product.isLowStock ? (
                      <span className="badge badge-warning">Low Stock</span>
                    ) : (
                      <span className="badge badge-success">In Stock</span>
                    )}
                  </td>
                  <td>
                    <div className="table-actions">
                      <Link to={`/products/${product.id}`} className="btn btn-ghost btn-sm" title="View">
                        👁️
                      </Link>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleEdit(product)}
                        title="Edit"
                      >
                        ✏️
                      </button>
                      {canDelete && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setDeleteTarget(product)}
                          title="Delete"
                        >
                          🗑️
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      {showModal && (
        <ProductModal
          product={editingProduct}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditingProduct(null); }}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Delete Product"
          message={`Are you sure you want to delete "${deleteTarget.name}"? This action cannot be undone.`}
          confirmLabel="Delete"
          confirmClass="btn-danger"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
