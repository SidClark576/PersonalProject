import {
  collection, doc, addDoc, setDoc, updateDoc, deleteDoc,
  getDocs, getDoc, query, where, orderBy, limit,
  onSnapshot, serverTimestamp, Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';

// ============================================
// Products
// ============================================

export function subscribeProducts(storeId, callback) {
  if (!storeId) return () => {};
  const q = query(
    collection(db, 'products'),
    where('storeId', '==', storeId),
    orderBy('name', 'asc')
  );
  return onSnapshot(q, (snapshot) => {
    const products = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    callback(products);
  });
}

export async function addProduct(storeId, productData) {
  const ref = await addDoc(collection(db, 'products'), {
    ...productData,
    storeId,
    currentStock: productData.currentStock || 0,
    lowStockThreshold: productData.lowStockThreshold || 10,
    isLowStock: (productData.currentStock || 0) <= (productData.lowStockThreshold || 10),
    imageUrl: productData.imageUrl || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateProduct(productId, updates) {
  await updateDoc(doc(db, 'products', productId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteProduct(productId) {
  await deleteDoc(doc(db, 'products', productId));
}

export async function getProduct(productId) {
  const snap = await getDoc(doc(db, 'products', productId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

// ============================================
// Stock Movements
// ============================================

export async function addStockMovement(storeId, movement) {
  const ref = await addDoc(collection(db, 'stockMovements'), {
    ...movement,
    storeId,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export function subscribeStockMovements(storeId, productId, maxResults, callback) {
  if (!storeId) return () => {};
  let q;
  if (productId) {
    q = query(
      collection(db, 'stockMovements'),
      where('storeId', '==', storeId),
      where('productId', '==', productId),
      orderBy('createdAt', 'desc'),
      limit(maxResults || 50)
    );
  } else {
    q = query(
      collection(db, 'stockMovements'),
      where('storeId', '==', storeId),
      orderBy('createdAt', 'desc'),
      limit(maxResults || 50)
    );
  }
  return onSnapshot(q, (snapshot) => {
    const movements = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    callback(movements);
  });
}

// ============================================
// Stores
// ============================================

export function subscribeUserStores(userId, callback) {
  if (!userId) return () => {};
  const q = query(
    collection(db, 'storeMembers'),
    where('userId', '==', userId)
  );
  return onSnapshot(q, async (snapshot) => {
    const memberships = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    const stores = [];
    for (const m of memberships) {
      const storeSnap = await getDoc(doc(db, 'stores', m.storeId));
      if (storeSnap.exists()) {
        stores.push({ id: storeSnap.id, ...storeSnap.data(), role: m.role });
      }
    }
    callback(stores);
  });
}

export async function getStoreById(storeId) {
  const snap = await getDoc(doc(db, 'stores', storeId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

// ============================================
// Notifications
// ============================================

export function subscribeNotifications(userId, maxResults, callback) {
  if (!userId) return () => {};
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(maxResults || 20)
  );
  return onSnapshot(q, (snapshot) => {
    const notifications = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    callback(notifications);
  });
}

export async function markNotificationRead(notificationId) {
  await updateDoc(doc(db, 'notifications', notificationId), { read: true });
}

export async function markAllNotificationsRead(userId) {
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', userId),
    where('read', '==', false)
  );
  const snapshot = await getDocs(q);
  const batch = [];
  snapshot.docs.forEach((d) => {
    batch.push(updateDoc(doc(db, 'notifications', d.id), { read: true }));
  });
  await Promise.all(batch);
}

// ============================================
// Insights
// ============================================

export function subscribeInsights(storeId, callback) {
  if (!storeId) return () => {};
  const q = query(
    collection(db, 'insights'),
    where('storeId', '==', storeId),
    orderBy('createdAt', 'desc'),
    limit(10)
  );
  return onSnapshot(q, (snapshot) => {
    const insights = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    callback(insights);
  });
}
