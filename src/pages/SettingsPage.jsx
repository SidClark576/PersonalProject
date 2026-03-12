import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { doc, updateDoc, collection, query, where, getDocs, addDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';
import './SettingsPage.css';

export default function SettingsPage() {
  const { currentUser, userProfile } = useAuth();
  const { activeStore, userRole, stores } = useStore();
  const [activeTab, setActiveTab] = useState('store');

  // Store profile
  const [storeName, setStoreName] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [storeCurrency, setStoreCurrency] = useState('USD');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  // Members
  const [members, setMembers] = useState([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('staff');
  const [inviting, setInviting] = useState(false);

  const canManage = userRole === 'owner' || userRole === 'admin';

  useEffect(() => {
    if (activeStore) {
      setStoreName(activeStore.name || '');
      setStoreAddress(activeStore.address || '');
      setStoreCurrency(activeStore.currency || 'USD');
    }
  }, [activeStore]);

  useEffect(() => {
    if (!activeStore || !canManage) return;
    loadMembers();
  }, [activeStore, canManage]);

  const loadMembers = async () => {
    const q = query(
      collection(db, 'storeMembers'),
      where('storeId', '==', activeStore.id)
    );
    const snap = await getDocs(q);
    const memberList = [];
    for (const d of snap.docs) {
      const data = d.data();
      // Fetch user info
      const userSnap = await getDocs(
        query(collection(db, 'users'), where('__name__', '==', data.userId))
      );
      const userData = userSnap.docs[0]?.data() || {};
      memberList.push({
        id: d.id,
        ...data,
        displayName: userData.displayName || 'Unknown',
        email: userData.email || '',
      });
    }
    setMembers(memberList);
  };

  const handleSaveStore = async () => {
    if (!activeStore) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'stores', activeStore.id), {
        name: storeName,
        address: storeAddress,
        currency: storeCurrency,
      });
      setSavedMsg('Store profile saved!');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim() || !activeStore) return;
    setInviting(true);
    try {
      // Note: In a real app you'd send an invite email. Here we create the membership
      // if the user already exists.
      const usersSnap = await getDocs(
        query(collection(db, 'users'), where('email', '==', inviteEmail.trim()))
      );
      if (usersSnap.empty) {
        alert('User not found. They must sign up first.');
        setInviting(false);
        return;
      }
      const invitedUser = usersSnap.docs[0];
      const membershipId = `${invitedUser.id}_${activeStore.id}`;
      await addDoc(collection(db, 'storeMembers'), {
        userId: invitedUser.id,
        storeId: activeStore.id,
        role: inviteRole,
        createdAt: serverTimestamp(),
      });
      setInviteEmail('');
      await loadMembers();
    } catch (err) {
      console.error(err);
    } finally {
      setInviting(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!confirm('Remove this member from the store?')) return;
    await deleteDoc(doc(db, 'storeMembers', memberId));
    await loadMembers();
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1>Settings</h1>
      </div>

      {/* Tabs */}
      <div className="settings-tabs">
        <button
          className={`report-tab ${activeTab === 'store' ? 'report-tab-active' : ''}`}
          onClick={() => setActiveTab('store')}
        >
          🏪 Store Profile
        </button>
        {canManage && (
          <button
            className={`report-tab ${activeTab === 'team' ? 'report-tab-active' : ''}`}
            onClick={() => setActiveTab('team')}
          >
            👥 Team Members
          </button>
        )}
        <button
          className={`report-tab ${activeTab === 'account' ? 'report-tab-active' : ''}`}
          onClick={() => setActiveTab('account')}
        >
          👤 Account
        </button>
      </div>

      {/* Store Profile */}
      {activeTab === 'store' && (
        <div className="card settings-card">
          <h3 className="mb-4">Store Profile</h3>
          <div className="settings-form">
            <div className="form-group">
              <label className="form-label">Store Name</label>
              <input
                className="form-input"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                disabled={!canManage}
                id="store-name-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <input
                className="form-input"
                value={storeAddress}
                onChange={(e) => setStoreAddress(e.target.value)}
                placeholder="123 Main St, City"
                disabled={!canManage}
                id="store-address-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Currency</label>
              <select
                className="form-select"
                value={storeCurrency}
                onChange={(e) => setStoreCurrency(e.target.value)}
                disabled={!canManage}
                id="store-currency-select"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="PHP">PHP (₱)</option>
                <option value="JPY">JPY (¥)</option>
                <option value="AUD">AUD ($)</option>
                <option value="CAD">CAD ($)</option>
              </select>
            </div>
            {canManage && (
              <div className="flex gap-3 items-center">
                <button
                  className="btn btn-primary"
                  onClick={handleSaveStore}
                  disabled={saving}
                  id="save-store-btn"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                {savedMsg && <span className="text-sm" style={{ color: 'var(--color-success)' }}>{savedMsg}</span>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Team Members */}
      {activeTab === 'team' && canManage && (
        <div className="card settings-card">
          <h3 className="mb-4">Team Members</h3>

          {/* Invite */}
          <div className="invite-form mb-6">
            <input
              className="form-input"
              type="email"
              placeholder="Email address to invite"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              id="invite-email"
            />
            <select
              className="form-select"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              id="invite-role"
            >
              <option value="staff">Staff</option>
              <option value="owner">Owner</option>
            </select>
            <button
              className="btn btn-primary"
              onClick={handleInvite}
              disabled={inviting || !inviteEmail.trim()}
              id="invite-btn"
            >
              {inviting ? 'Inviting...' : 'Invite'}
            </button>
          </div>

          {/* Members List */}
          <div className="table-container">
            <table className="data-table" id="members-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id}>
                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{m.displayName}</td>
                    <td>{m.email}</td>
                    <td>
                      <span className={`badge ${m.role === 'owner' ? 'badge-info' : m.role === 'admin' ? 'badge-warning' : 'badge-success'}`}>
                        {m.role}
                      </span>
                    </td>
                    <td>
                      {m.userId !== currentUser?.uid && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleRemoveMember(m.id)}
                          title="Remove member"
                        >
                          🗑️
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Account */}
      {activeTab === 'account' && (
        <div className="card settings-card">
          <h3 className="mb-4">Account</h3>
          <div className="settings-form">
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-input" value={userProfile?.displayName || ''} disabled />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" value={currentUser?.email || ''} disabled />
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <input className="form-input" value={userRole} disabled style={{ textTransform: 'capitalize' }} />
            </div>
            <div className="form-group">
              <label className="form-label">Stores</label>
              <input className="form-input" value={`${stores.length} store${stores.length !== 1 ? 's' : ''}`} disabled />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
