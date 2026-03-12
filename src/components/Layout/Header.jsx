import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { logOut } from '../../services/auth';
import { subscribeNotifications, markNotificationRead, markAllNotificationsRead } from '../../services/firestore';
import './Header.css';

export default function Header({ onMenuToggle }) {
  const { currentUser } = useAuth();
  const { activeStore } = useStore();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    const unsub = subscribeNotifications(currentUser.uid, 15, setNotifications);
    return unsub;
  }, [currentUser]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = async () => {
    await logOut();
    navigate('/login');
  };

  const handleMarkRead = async (id) => {
    await markNotificationRead(id);
  };

  const handleMarkAllRead = async () => {
    if (currentUser) {
      await markAllNotificationsRead(currentUser.uid);
    }
  };

  return (
    <header className="header">
      <div className="header-left">
        <button className="btn-ghost header-menu-btn" onClick={onMenuToggle}>
          ☰
        </button>
        {activeStore && (
          <span className="header-store-name">{activeStore.name}</span>
        )}
      </div>

      <div className="header-right">
        {/* Notification bell */}
        <div className="header-notif-wrapper">
          <button
            className="btn-ghost header-notif-btn"
            onClick={() => setShowNotifPanel(!showNotifPanel)}
            id="notification-bell"
          >
            🔔
            {unreadCount > 0 && (
              <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>

          {showNotifPanel && (
            <div className="notif-panel">
              <div className="notif-panel-header">
                <h4>Notifications</h4>
                {unreadCount > 0 && (
                  <button className="btn-ghost btn-sm" onClick={handleMarkAllRead}>
                    Mark all read
                  </button>
                )}
              </div>
              <div className="notif-panel-body">
                {notifications.length === 0 ? (
                  <p className="notif-empty">No notifications yet</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`notif-item ${!n.read ? 'notif-unread' : ''}`}
                      onClick={() => handleMarkRead(n.id)}
                    >
                      <span className="notif-icon">
                        {n.type === 'low-stock' ? '⚠️' : n.type === 'anomaly' ? '🔍' : '📦'}
                      </span>
                      <div className="notif-content">
                        <p className="notif-message">{n.message}</p>
                        <span className="notif-time">
                          {n.createdAt?.toDate?.()
                            ? n.createdAt.toDate().toLocaleDateString()
                            : 'Just now'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <button className="btn-ghost header-logout-btn" onClick={handleLogout} id="logout-btn">
          Logout
        </button>
      </div>
    </header>
  );
}
