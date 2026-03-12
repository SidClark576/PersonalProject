import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from './firebase';

/**
 * Upload a product image and return the download URL.
 */
export async function uploadProductImage(storeId, productId, file) {
  const storageRef = ref(storage, `stores/${storeId}/products/${productId}/${file.name}`);
  await uploadBytes(storageRef, file);
  const url = await getDownloadURL(storageRef);
  return url;
}
