import { createContext, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { subscribeUserStores } from '../services/firestore';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';

const StoreContext = createContext(null);

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}

export function StoreProvider({ children }) {
  const { currentUser, userProfile } = useAuth();
  const [stores, setStores] = useState([]);
  const [activeStore, setActiveStoreState] = useState(null);
  const [loading, setLoading] = useState(true);

  // Subscribe to user's stores
  useEffect(() => {
    if (!currentUser) {
      setStores([]);
      setActiveStoreState(null);
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeUserStores(currentUser.uid, (storeList) => {
      setStores(storeList);

      // Auto-select active store
      if (storeList.length > 0) {
        const activeId = userProfile?.activeStoreId;
        const found = storeList.find((s) => s.id === activeId);
        setActiveStoreState(found || storeList[0]);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, [currentUser, userProfile?.activeStoreId]);

  const setActiveStore = async (store) => {
    setActiveStoreState(store);
    if (currentUser) {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        activeStoreId: store.id,
      });
    }
  };

  const value = {
    stores,
    activeStore,
    setActiveStore,
    loading,
    userRole: activeStore?.role || userProfile?.role || 'staff',
    currency: activeStore?.currency || 'USD',
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
    </StoreContext.Provider>
  );
}
