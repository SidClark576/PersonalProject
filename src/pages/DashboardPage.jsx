import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { subscribeProducts, subscribeStockMovements, subscribeInsights } from '../services/firestore';
import './DashboardPage.css';

export default function DashboardPage() {
  const { activeStore } = useStore();
  const { currentUser } = useAuth();
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeStore) return;
    const unsubProducts = subscribeProducts(activeStore.id, (data) => {
      setProducts(data);
      setLoading(false);
    });
    const unsubMovements = subscribeStockMovements(activeStore.id, null, 10, setMovements);
    const unsubInsights = subscribeInsights(activeStore.id, setInsights);
    return () => {
      unsubProducts();
      unsubMovements();
      unsubInsights();
    };
  }, [activeStore]);

  // KPI calculations
  const totalProducts = products.length;
  const lowStockProducts = products.filter((p) => p.isLowStock);
  const totalStockValue = products.reduce(
    (sum, p) => sum + (p.currentStock || 0) * (p.price || 0), 0
  );
  const todayMovements = movements.filter((m) => {
    if (!m.createdAt?.toDate) return false;
    const d = m.createdAt.toDate();
    const today = new Date();
    return d.toDateString() === today.toDateString();
  });

  const formatCurrency = (val) => {
    if (val >= 1000000) return `$${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `$${(val / 1000).toFixed(1)}K`;
    return `$${val.toFixed(2)}`;
  };

  if (loading) {
    return <div className="loading-page"><div className="spinner"></div></div>;
  }

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Dashboard</h1>
        <Link to="/products" className="btn btn-primary">+ Add Product</Link>
      </div>

      {/* KPI Cards */}
      <div className="grid-kpi">
        <div className="kpi-card" style={{ '--kpi-color': 'var(--color-primary)' }}>
          <div className="kpi-icon" style={{ background: 'var(--color-primary-glow)' }}>📦</div>
          <div className="kpi-value">{totalProducts}</div>
          <div className="kpi-label">Total Products</div>
        </div>
        <div className="kpi-card" style={{ '--kpi-color': 'var(--color-success)' }}>
          <div className="kpi-icon" style={{ background: 'var(--color-success-bg)' }}>💰</div>
          <div className="kpi-value">{formatCurrency(totalStockValue)}</div>
          <div className="kpi-label">Stock Value</div>
        </div>
        <div className="kpi-card" style={{ '--kpi-color': lowStockProducts.length > 0 ? 'var(--color-warning)' : 'var(--color-success)' }}>
          <div className="kpi-icon" style={{ background: lowStockProducts.length > 0 ? 'var(--color-warning-bg)' : 'var(--color-success-bg)' }}>
            {lowStockProducts.length > 0 ? '⚠️' : '✅'}
          </div>
          <div className="kpi-value">{lowStockProducts.length}</div>
          <div className="kpi-label">Low Stock Items</div>
        </div>
        <div className="kpi-card" style={{ '--kpi-color': 'var(--color-secondary)' }}>
          <div className="kpi-icon" style={{ background: 'rgba(6, 182, 212, 0.1)' }}>📈</div>
          <div className="kpi-value">{todayMovements.length}</div>
          <div className="kpi-label">Movements Today</div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Low Stock Alerts */}
        <div className="card dashboard-alerts-card">
          <div className="card-header">
            <h3>⚠️ Low Stock Alerts</h3>
            {lowStockProducts.length > 0 && (
              <span className="badge badge-warning">{lowStockProducts.length}</span>
            )}
          </div>
          {lowStockProducts.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
              <p>All products are well-stocked! 🎉</p>
            </div>
          ) : (
            <div className="alert-list">
              {lowStockProducts.map((p) => (
                <Link to={`/products/${p.id}`} key={p.id} className="alert-item">
                  <div className="alert-item-info">
                    <span className="alert-item-name">{p.name}</span>
                    <span className="alert-item-sku">{p.sku}</span>
                  </div>
                  <div className="alert-item-stock">
                    <span className="alert-stock-value">{p.currentStock}</span>
                    <span className="alert-stock-threshold">/ {p.lowStockThreshold}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="card dashboard-activity-card">
          <div className="card-header">
            <h3>📋 Recent Activity</h3>
          </div>
          {movements.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
              <p>No recent activity.</p>
            </div>
          ) : (
            <div className="activity-list">
              {movements.map((m) => (
                <div key={m.id} className="activity-item">
                  <span className={`activity-icon ${m.type === 'stock-in' ? 'activity-in' : 'activity-out'}`}>
                    {m.type === 'stock-in' ? '📥' : '📤'}
                  </span>
                  <div className="activity-content">
                    <span className="activity-text">
                      <strong>{m.type === 'stock-in' ? '+' : '-'}{m.quantity}</strong>{' '}
                      {m.reason || (m.type === 'stock-in' ? 'Restocked' : 'Sold/Used')}
                    </span>
                    <span className="activity-time">
                      {m.createdAt?.toDate?.()
                        ? m.createdAt.toDate().toLocaleString()
                        : 'Just now'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Insights */}
        <div className="card dashboard-insights-card">
          <div className="card-header">
            <h3>🧠 Insights</h3>
            <span className="badge badge-info">AI</span>
          </div>
          {insights.length === 0 ? (
            <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
              <p>Insights will appear here once enough data is collected.</p>
            </div>
          ) : (
            <div className="insights-list">
              {insights.map((insight) => (
                <div key={insight.id} className={`insight-card insight-${insight.type || 'info'}`}>
                  <span className="insight-icon">
                    {insight.type === 'low-stock-trend' ? '📉' :
                     insight.type === 'anomaly' ? '🔍' : '💡'}
                  </span>
                  <div className="insight-content">
                    <span className="insight-title">{insight.title}</span>
                    <span className="insight-desc">{insight.description}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
