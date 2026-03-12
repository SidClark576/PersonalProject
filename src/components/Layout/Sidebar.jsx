import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import './Sidebar.css';

const navItems = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/products', label: 'Products', icon: '📦' },
  { path: '/reports', label: 'Reports', icon: '📋' },
  { path: '/settings', label: 'Settings', icon: '⚙️' },
];

export default function Sidebar({ isOpen, onClose }) {
  const { userProfile } = useAuth();
  const { activeStore, stores, setActiveStore } = useStore();

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose}></div>}
      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-logo">
            <span className="logo-icon">📋</span>
            <span className="logo-text">StockPilot</span>
          </div>
        </div>

        {/* Store Switcher */}
        {stores.length > 1 && (
          <div className="sidebar-store-switcher">
            <label className="form-label">Store</label>
            <select
              className="form-select store-select"
              value={activeStore?.id || ''}
              onChange={(e) => {
                const store = stores.find((s) => s.id === e.target.value);
                if (store) setActiveStore(store);
              }}
            >
              {stores.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Navigation */}
        <nav className="sidebar-nav">
          {navItems.map(({ path, label, icon }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
              }
              onClick={onClose}
            >
              <span className="sidebar-link-icon">{icon}</span>
              <span className="sidebar-link-label">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User info */}
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar">
              {(userProfile?.displayName || 'U')[0].toUpperCase()}
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{userProfile?.displayName || 'User'}</span>
              <span className="sidebar-user-role">{activeStore?.role || userProfile?.role || 'staff'}</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
