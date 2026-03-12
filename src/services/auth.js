import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

/**
 * Sign up a new user and create their Firestore profile + first store.
 */
export async function signUp(email, password, displayName, storeName) {
  const { user } = await createUserWithEmailAndPassword(auth, email, password);

  await updateProfile(user, { displayName });

  // Create user document
  await setDoc(doc(db, 'users', user.uid), {
    displayName,
    email,
    role: 'owner',
    activeStoreId: null,
    createdAt: serverTimestamp(),
  });

  // Create the user's first store
  const storeRef = doc(db, 'stores', `${user.uid}_store`);
  await setDoc(storeRef, {
    name: storeName || `${displayName}'s Store`,
    address: '',
    ownerId: user.uid,
    createdAt: serverTimestamp(),
  });

  // Create store membership
  await setDoc(doc(db, 'storeMembers', `${user.uid}_${storeRef.id}`), {
    userId: user.uid,
    storeId: storeRef.id,
    role: 'owner',
    createdAt: serverTimestamp(),
  });

  // Set active store
  await setDoc(doc(db, 'users', user.uid), {
    activeStoreId: storeRef.id,
  }, { merge: true });

  return user;
}

/**
 * Log in an existing user.
 */
export async function logIn(email, password) {
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  return user;
}

/**
 * Log out the current user.
 */
export async function logOut() {
  await signOut(auth);
}

/**
 * Send a password reset email.
 */
export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}
