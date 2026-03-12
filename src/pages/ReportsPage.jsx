import { useState, useEffect, useRef } from 'react';
import { useStore } from '../context/StoreContext';
import { subscribeProducts, subscribeStockMovements } from '../services/firestore';
import { exportToCSV, exportToPDF } from '../utils/export';
import { formatCurrency } from '../utils/currencyFormatter';
import './ReportsPage.css';

export default function ReportsPage() {
  const { activeStore, currency } = useStore();
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('inventory');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const printRef = useRef();

  useEffect(() => {
    if (!activeStore) return;
    const unsubProducts = subscribeProducts(activeStore.id, (data) => {
      setProducts(data);
      setLoading(false);
    });
    const unsubMovements = subscribeStockMovements(activeStore.id, null, 200, setMovements);
    return () => {
      unsubProducts();
      unsubMovements();
    };
  }, [activeStore]);

  // Filter movements by date range
  const filteredMovements = movements.filter((m) => {
    if (!m.createdAt?.toDate) return true;
    const d = m.createdAt.toDate();
    if (dateFrom && d < new Date(dateFrom)) return false;
    if (dateTo) {
      const toEnd = new Date(dateTo);
      toEnd.setHours(23, 59, 59, 999);
      if (d > toEnd) return false;
    }
    return true;
  });

  // Find product name for a movement
  const getProductName = (productId) => {
    const p = products.find((pr) => pr.id === productId);
    return p ? p.name : 'Unknown';
  };

  const handleExportCSV = () => {
    if (activeTab === 'inventory') {
      const rows = products.map((p) => ({
        Name: p.name,
        SKU: p.sku,
        Category: p.category || '',
        Price: p.price || 0,
        'Current Stock': p.currentStock || 0,
        Unit: p.unit || 'pcs',
        'Threshold': p.lowStockThreshold || 10,
        Status: p.isLowStock ? 'Low Stock' : 'In Stock',
      }));
      exportToCSV(rows, `inventory-report-${new Date().toISOString().slice(0, 10)}`);
    } else {
      const rows = filteredMovements.map((m) => ({
        Product: getProductName(m.productId),
        Type: m.type,
        Quantity: m.quantity,
        Reason: m.reason || '',
        Date: m.createdAt?.toDate?.() ? m.createdAt.toDate().toLocaleString() : '',
      }));
      exportToCSV(rows, `stock-movements-${new Date().toISOString().slice(0, 10)}`);
    }
  };

  const handleExportPDF = () => {
    if (activeTab === 'inventory') {
      const headers = ['Name', 'SKU', 'Category', 'Price', 'Stock', 'Status'];
      const rows = products.map((p) => [
        p.name,
        p.sku,
        p.category || '—',
        formatCurrency(p.price || 0, currency),
        `${p.currentStock || 0} ${p.unit || 'pcs'}`,
        p.isLowStock ? 'Low Stock' : 'In Stock',
      ]);
      exportToPDF('Inventory Report', headers, rows, `inventory-report-${new Date().toISOString().slice(0, 10)}`);
    } else {
      const headers = ['Product', 'Type', 'Quantity', 'Reason', 'Date'];
      const rows = filteredMovements.map((m) => [
        getProductName(m.productId),
        m.type === 'stock-in' ? 'Stock In' : 'Stock Out',
        String(m.quantity),
        m.reason || '—',
        m.createdAt?.toDate?.() ? m.createdAt.toDate().toLocaleDateString() : '—',
      ]);
      exportToPDF('Stock Movement Report', headers, rows, `stock-movements-${new Date().toISOString().slice(0, 10)}`);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <div className="loading-page"><div className="spinner"></div></div>;
  }

  return (
    <div className="page-content" ref={printRef}>
      <div className="page-header">
        <h1>Reports</h1>
        <div className="report-actions no-print">
          <button className="btn btn-secondary btn-sm" onClick={handleExportCSV} id="export-csv-btn">
            📄 Export CSV
          </button>
          <button className="btn btn-secondary btn-sm" onClick={handleExportPDF} id="export-pdf-btn">
            📑 Export PDF
          </button>
          <button className="btn btn-secondary btn-sm" onClick={handlePrint} id="print-btn">
            🖨️ Print
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="report-tabs no-print">
        <button
          className={`report-tab ${activeTab === 'inventory' ? 'report-tab-active' : ''}`}
          onClick={() => setActiveTab('inventory')}
        >
          📦 Inventory Summary
        </button>
        <button
          className={`report-tab ${activeTab === 'movements' ? 'report-tab-active' : ''}`}
          onClick={() => setActiveTab('movements')}
        >
          📋 Stock Movements
        </button>
      </div>

      {/* Inventory Tab */}
      {activeTab === 'inventory' && (
        <div className="card">
          <div className="report-summary">
            <div className="report-stat">
              <span className="report-stat-value">{products.length}</span>
              <span className="report-stat-label">Total Products</span>
            </div>
            <div className="report-stat">
              <span className="report-stat-value">
                {formatCurrency(products.reduce((s, p) => s + (p.currentStock || 0) * (p.price || 0), 0), currency)}
              </span>
              <span className="report-stat-label">Total Value</span>
            </div>
            <div className="report-stat">
              <span className="report-stat-value">{products.filter((p) => p.isLowStock).length}</span>
              <span className="report-stat-label">Low Stock</span>
            </div>
          </div>

          <div className="table-container mt-4">
            <table className="data-table" id="inventory-report-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Value</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{p.name}</td>
                    <td><code className="product-sku">{p.sku}</code></td>
                    <td>{p.category || '—'}</td>
                    <td>{formatCurrency(p.price || 0, currency)}</td>
                    <td>{p.currentStock || 0} {p.unit || 'pcs'}</td>
                    <td>{formatCurrency((p.currentStock || 0) * (p.price || 0), currency)}</td>
                    <td>
                      {p.isLowStock ? (
                        <span className="badge badge-warning">Low</span>
                      ) : (
                        <span className="badge badge-success">OK</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Movements Tab */}
      {activeTab === 'movements' && (
        <div className="card">
          <div className="report-filters no-print">
            <div className="form-group">
              <label className="form-label">From</label>
              <input
                type="date"
                className="form-input"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                id="date-from"
              />
            </div>
            <div className="form-group">
              <label className="form-label">To</label>
              <input
                type="date"
                className="form-input"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                id="date-to"
              />
            </div>
            <div className="report-count">
              <span className="text-muted text-sm">{filteredMovements.length} movements</span>
            </div>
          </div>

          <div className="table-container mt-4">
            <table className="data-table" id="movements-report-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Type</th>
                  <th>Quantity</th>
                  <th>Reason</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {filteredMovements.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center text-muted" style={{ padding: 'var(--space-8)' }}>
                      No movements found for the selected date range.
                    </td>
                  </tr>
                ) : (
                  filteredMovements.map((m) => (
                    <tr key={m.id}>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
                        {getProductName(m.productId)}
                      </td>
                      <td>
                        <span className={`badge ${m.type === 'stock-in' ? 'badge-success' : 'badge-danger'}`}>
                          {m.type === 'stock-in' ? '📥 In' : '📤 Out'}
                        </span>
                      </td>
                      <td style={{ color: m.type === 'stock-in' ? 'var(--color-success)' : 'var(--color-danger)' }}>
                        {m.type === 'stock-in' ? '+' : '-'}{m.quantity}
                      </td>
                      <td>{m.reason || '—'}</td>
                      <td className="text-muted text-sm">
                        {m.createdAt?.toDate?.() ? m.createdAt.toDate().toLocaleString() : 'Just now'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
