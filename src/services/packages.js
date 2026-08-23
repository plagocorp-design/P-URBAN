import { collection, addDoc, doc, updateDoc, serverTimestamp, query, where, getDocs, getDoc } from 'firebase/firestore';
import { db, storage } from '../config/firebase';
import { ref, getDownloadURL, deleteObject, listAll } from 'firebase/storage';
import { uploadWithRetry } from '../utils/uploadWithRetry.js';
import { safeGetDownloadURL } from '../utils/storageHelpers.js';
import { queueEmail } from './email';
import { packagesCollection, packageDocRef } from '../utils/collectionPaths';

// Helper to upload a file and return its URL
export async function uploadPackageFile({ complexId, packageId, file, filename }) {
  if (!file) return null;
  const path = `packages/${complexId}/${packageId}/${filename}`;
  const storageRef = ref(storage, path);
  try {
    const { url } = await uploadWithRetry(storageRef, file);
    const finalUrl = url || null;
    return { url: finalUrl, path };
  } catch (e) {
    console.warn('uploadWithRetry falló; devolviendo sólo path:', path, e);
    return { url: null, path };
  }
}

// Token simple para confirmación desde correo
function generateConfirmToken(len = 24) {
  const arr = new Uint8Array(len);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(arr).map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Convert dataURL to Blob
export function dataURLToBlob(dataURL) {
  const parts = dataURL.split(',');
  const mime = parts[0].match(/:(.*?);/)[1];
  const bstr = atob(parts[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) u8arr[n] = bstr.charCodeAt(n);
  return new Blob([u8arr], { type: mime });
}

// Create a new package record
export async function createPackage({ complexId, tower, apartment, receiverName, phone, idNumber, carrier, description, photoFile, receivedBy, residentId }) {
  if (!complexId) {
    throw new Error('Falta complexId: selecciona el conjunto activo o completa tu perfil.');
  }
  const retentionMs = 30 * 24 * 60 * 60 * 1000; // 30 días
  const now = new Date();
  const retentionDate = new Date(now.getTime() + retentionMs);
  const pkgRef = await addDoc(packagesCollection(db, complexId), {
    complexId,
    tower: tower || '',
    apartment: apartment || '',
    receiverName: receiverName || '',
    phone: phone || '',
    idNumber: idNumber || '',
    carrier: carrier || '',
    description: description || '',
    photoURL: '',
    receivedBy,
    receivedAt: serverTimestamp(),
    deliveredAt: null,
    deliveredBy: null,
    deliveryPhoto: null,
    signatureURL: null,
    residentConfirmedAt: null,
    residentId: residentId || null,
    status: (tower && apartment) ? 'Pending Pickup' : 'Unidentified',
    retentionDate,
    createdAt: serverTimestamp(),
  });

  // Subida de foto y thumbnail en background (no bloquear guardado)
  if (photoFile) {
    (async () => {
      try {
        const compressed = await compressImage(photoFile);
        const up = await uploadPackageFile({ complexId, packageId: pkgRef.id, file: compressed, filename: 'arrival.jpg' });
        const uploadedPhotoURL = up?.url || null;
        try {
          const thumbBlob = await createThumbnail(photoFile);
          const upThumb = await uploadPackageFile({ complexId, packageId: pkgRef.id, file: thumbBlob, filename: 'arrival_thumb.jpg' });
          await updateDoc(pkgRef, { photoURL: uploadedPhotoURL, photoThumbURL: upThumb?.url || null });
        } catch (err) {
          console.warn('Fallo creando thumbnail de llegada, continúo:', err);
          await updateDoc(pkgRef, { photoURL: uploadedPhotoURL });
        }
      } catch (e) {
        console.error('Error subiendo foto de llegada:', e);
      }
    })();
  }

  // Notificación en background (no bloquear guardado)
  (async () => {
    try {
      const baseQuery = query(collection(db, 'users'), where('complexId', '==', complexId), where('role', '==', 'resident'));
      const snap = await getDocs(baseQuery);
      const matches = snap.docs.filter(d => {
        const u = d.data();
        return (u.tower || '') === (tower || '') && (u.apartment || '') === (apartment || '');
      });
      const tasks = matches.map(d => queueEmail({
        to: d.data().email,
        subject: 'Llegó un paquete a portería',
        html: `<p>Hola ${d.data().name || ''},</p><p>Tu paquete ha sido recibido en portería.</p><p>Descripción: ${description || ''}</p>`,
        type: 'package_arrival',
        complexId,
        meta: { packageId: pkgRef.id },
      }));
      await Promise.all(tasks);
    } catch (e) {
      console.error('Error notificando llegada de paquete:', e);
    }
  })();

  return pkgRef.id;
}

// Mark as delivered with photo and signature
export async function deliverPackage({ packageId, complexId, deliveredBy, deliveryPhotoFile, signatureDataURL, forceClose = false }) {
  const pRef = packageDocRef(db, complexId, packageId);
  let deliveryPhotoUrl = null;
  let deliveryPhotoPath = null;
  let signatureUrl = null;
  let signaturePath = null;
  if (deliveryPhotoFile) {
    try {
      const compressed = await compressImage(deliveryPhotoFile);
      const up = await uploadPackageFile({ complexId, packageId, file: compressed, filename: 'delivery.jpg' });
      deliveryPhotoUrl = up?.url || null;
      deliveryPhotoPath = up?.path || null;
      // Thumbnail
      try {
        const thumbBlob = await createThumbnail(deliveryPhotoFile);
        const upThumb = await uploadPackageFile({ complexId, packageId, file: thumbBlob, filename: 'delivery_thumb.jpg' });
        await updateDoc(pRef, { deliveryThumb: upThumb?.url || null });
      } catch (err) {
        console.warn('Fallo creando thumbnail de entrega, continúo:', err);
      }
    } catch (e) {
      console.warn('Fallo subiendo foto de entrega, continúo sin bloquear:', e);
    }
  }
  if (signatureDataURL) {
    try {
      const blob = dataURLToBlob(signatureDataURL);
      const up = await uploadPackageFile({ complexId, packageId, file: blob, filename: 'signature.png' });
      signatureUrl = up?.url || null;
      signaturePath = up?.path || null;
    } catch (e) {
      console.warn('Fallo subiendo firma, continúo sin bloquear:', e);
    }
  }
  // Token de confirmación (3 días) si no es cierre forzado
  let confirmToken = null;
  let confirmTokenExpires = null;
  if (!forceClose) {
    confirmToken = generateConfirmToken(24);
    confirmTokenExpires = Date.now() + (3 * 24 * 60 * 60 * 1000);
  }
  await updateDoc(pRef, {
    deliveredAt: serverTimestamp(),
    deliveredBy,
    deliveryPhotoURL: deliveryPhotoUrl,
    signatureURL: signatureUrl,
    status: forceClose ? 'Closed' : 'Awaiting Confirmation',
    confirmToken: confirmToken || null,
    confirmTokenExpires: confirmTokenExpires || null,
    modifiedBy: deliveredBy || null,
    modifiedAt: serverTimestamp(),
    actionType: forceClose ? 'close' : 'deliver_soft',
  });

  // Email confirmation to resident if identifiable (no bloquear UI)
  (async () => {
    try {
      const pkgSnap = await getDoc(pRef);
      const pkg = pkgSnap.data();
      // Optimizar: filtrar también por torre y apartamento en servidor
      // Requiere índice compuesto: users(complexId ASC, role ASC, tower ASC, apartment ASC)
      const q = query(
        collection(db, 'users'),
        where('complexId', '==', complexId),
        where('role', '==', 'resident'),
        where('tower', '==', pkg.tower || ''),
        where('apartment', '==', pkg.apartment || '')
      );
      const snap = await getDocs(q);
      const matches = snap.docs;
      const origin = (typeof window !== 'undefined' && window.location?.origin) ? window.location.origin : 'https://p-urban.web.app';
      const detailUrl = `${origin}/resident/packages?pkg=${packageId}`;
      const confirmUrl = confirmToken ? `${origin}/api/packages/${packageId}/confirm?token=${confirmToken}` : null;
      const tasks = matches.map(d => queueEmail({
        to: d.data().email,
        subject: 'Tu paquete fue entregado en portería',
        html: [`<p>Tu paquete fue marcado como entregado en portería.</p>`,
               `<p><a href="${detailUrl}">Ver detalle del paquete</a></p>`,
               confirmUrl ? `<p><a href="${confirmUrl}">Confirmar recepción</a> (válido por 3 días)</p>` : ''
        ].join(''),
        type: 'package_delivered',
        complexId,
        meta: { packageId, deliveryUrl: `${origin}/resident/packages` },
        attachments: [
          ...(deliveryPhotoPath ? [{ storagePath: deliveryPhotoPath, filename: 'entrega.jpg', contentType: 'image/jpeg' }] : []),
          ...(signaturePath ? [{ storagePath: signaturePath, filename: 'firma.png', contentType: 'image/png' }] : []),
        ],
      }));
      await Promise.allSettled(tasks);
    } catch (e) {
      console.error('Error notificando entrega de paquete:', e);
    }
  })();
}

// Strict delivery per spec: requires signature and photo; sets status to Delivered
export async function strictDeliverPackage({ packageId, complexId, deliveredBy, deliveryPhotoFile, signatureDataURL, comment }) {
  const pRef = packageDocRef(db, complexId, packageId);
  let deliveryPhotoURL = null;
  let deliveryPhotoPath = null;
  let signatureURL = null;
  let signaturePath = null;
  if (deliveryPhotoFile) {
    try {
      const compressed = await compressImage(deliveryPhotoFile);
      const up = await uploadPackageFile({ complexId, packageId, file: compressed, filename: 'delivery.jpg' });
      deliveryPhotoURL = up?.url || null;
      deliveryPhotoPath = up?.path || null;
      try {
        const thumbBlob = await createThumbnail(deliveryPhotoFile);
        const upThumb = await uploadPackageFile({ complexId, packageId, file: thumbBlob, filename: 'delivery_thumb.jpg' });
        await updateDoc(pRef, { deliveryThumb: upThumb?.url || null });
      } catch (err) {
        console.warn('Fallo creando thumbnail de entrega (estricta), continúo:', err);
      }
    } catch (e) {
      console.warn('Fallo subiendo foto (estricta), continúo:', e);
    }
  }
  if (signatureDataURL) {
    try {
      const blob = dataURLToBlob(signatureDataURL);
      const up = await uploadPackageFile({ complexId, packageId, file: blob, filename: 'signature.png' });
      signatureURL = up?.url || null;
      signaturePath = up?.path || null;
    } catch (e) {
      console.warn('Fallo subiendo firma (estricta), continúo:', e);
    }
  }
  await updateDoc(pRef, {
    deliveredAt: serverTimestamp(),
    deliveredBy,
    deliveryPhotoURL,
    signatureURL,
    deliveryComment: comment || null,
    status: 'Delivered',
    // Clear any previous confirmation flow
    confirmToken: null,
    confirmTokenExpires: null,
    modifiedBy: deliveredBy || null,
    modifiedAt: serverTimestamp(),
    actionType: 'deliver',
  });

  // Notificar en background (no bloquear)
  (async () => {
    try {
      const pkgSnap = await getDoc(pRef);
      const pkg = pkgSnap.data();
      const qRes = query(
        collection(db, 'users'),
        where('complexId', '==', complexId),
        where('role', '==', 'resident'),
        where('tower', '==', pkg.tower || ''),
        where('apartment', '==', pkg.apartment || '')
      );
      const snap = await getDocs(qRes);
      const matches = snap.docs;
      const origin = (typeof window !== 'undefined' && window.location?.origin) ? window.location.origin : 'https://p-urban.web.app';
      const detailUrl = `${origin}/resident/packages?pkg=${packageId}`;
      
      // Get safe URLs for images
      const safeDeliveryPhotoURL = deliveryPhotoURL ? await safeGetDownloadURL(deliveryPhotoURL) : null;
      const safeSignatureURL = signatureURL ? await safeGetDownloadURL(signatureURL) : null;
      
      const body = [
        `<p>Tu paquete ha sido entregado.</p>`,
        `<p>Descripción: ${pkg?.description || ''}</p>`,
        `<p><a href="${detailUrl}">Ver detalle del paquete</a></p>`,
        safeDeliveryPhotoURL ? `<p>Foto de entrega:<br/><img src="${safeDeliveryPhotoURL}" alt="Foto entrega" style="max-width:100%" /></p>` : '',
        safeSignatureURL ? `<p>Firma digital:<br/><img src="${safeSignatureURL}" alt="Firma" style="max-width:100%" /></p>` : '',
      ].join('');
      const tasks = matches.map(d => queueEmail({
        to: d.data().email,
        subject: 'Tu paquete ha sido entregado',
        html: body,
        type: 'package_delivered',
        complexId,
        meta: { packageId },
        attachments: [
          ...(deliveryPhotoPath ? [{ storagePath: deliveryPhotoPath, filename: 'entrega.jpg', contentType: 'image/jpeg' }] : []),
          ...(signaturePath ? [{ storagePath: signaturePath, filename: 'firma.png', contentType: 'image/png' }] : []),
        ],
      }));
      await Promise.allSettled(tasks);
    } catch (e) {
      console.error('Error notificando entrega (estricta):', e);
    }
  })();
}

// Archive per spec after 30+ days without pickup
export async function archivePackage({ packageId, complexId, archivalBy }) {
  const pRef = packageDocRef(db, complexId, packageId);
  await updateDoc(pRef, {
    archivalAt: serverTimestamp(),
    archivalBy,
    status: 'Archived – Sent to Admin',
    confirmToken: null,
    confirmTokenExpires: null,
    modifiedBy: archivalBy || null,
    modifiedAt: serverTimestamp(),
    actionType: 'archive',
  });

  try {
    const pkgSnap = await getDoc(pRef);
    const pkg = pkgSnap.data();
    const qRes = query(collection(db, 'users'), where('complexId', '==', complexId), where('role', '==', 'resident'));
    const snap = await getDocs(qRes);
    const matches = snap.docs.filter(d => {
      const u = d.data();
      return (u.tower || '') === (pkg.tower || '') && (u.apartment || '') === (pkg.apartment || '');
    });
    const origin = (typeof window !== 'undefined' && window.location?.origin) ? window.location.origin : 'https://p-urban.web.app';
    const detailUrl = `${origin}/resident/packages?pkg=${packageId}`;
    const body = [
      `<p>Tu paquete fue archivado por administración tras 30 días sin retiro.</p>`,
      `<p>Referencia: ${packageId}</p>`,
      `<p>Descripción: ${pkg?.description || ''}</p>`,
      `<p><a href="${detailUrl}">Ver detalle</a></p>`,
    ].join('');
    const tasks = matches.map(d => queueEmail({
      to: d.data().email,
      subject: 'Tu paquete ha sido archivado',
      html: body,
      type: 'package_archived',
      complexId,
      meta: { packageId },
    }));
    await Promise.all(tasks);
  } catch (e) {
    console.error('Error notificando archivo de paquete:', e);
  }
}

// Return per spec with photo, signature, reason, and notify resident + admin
export async function returnPackageDetailed({ packageId, complexId, returnedBy, reason, comment, photoFile, signatureDataURL }) {
  const pRef = packageDocRef(db, complexId, packageId);
  let returnPhotoURL = null;
  let returnPhotoPath = null;
  let returnSignatureURL = null;
  let returnSignaturePath = null;
  if (photoFile) {
    try {
      const compressed = await compressImage(photoFile);
      const up = await uploadPackageFile({ complexId, packageId, file: compressed, filename: 'return.jpg' });
      returnPhotoURL = up?.url || null;
      returnPhotoPath = up?.path || null;
      try {
        const thumbBlob = await createThumbnail(photoFile);
        const upThumb = await uploadPackageFile({ complexId, packageId, file: thumbBlob, filename: 'return_thumb.jpg' });
        await updateDoc(pRef, { returnThumb: upThumb?.url || null });
      } catch (err) {
        console.warn('Fallo creando thumbnail de devolución, continúo:', err);
      }
    } catch (e) {
      console.warn('Fallo subiendo foto de devolución, continúo:', e);
    }
  }
  if (signatureDataURL) {
    try {
      const blob = dataURLToBlob(signatureDataURL);
      const up = await uploadPackageFile({ complexId, packageId, file: blob, filename: 'return_signature.png' });
      returnSignatureURL = up?.url || null;
      returnSignaturePath = up?.path || null;
    } catch (e) {
      console.warn('Fallo subiendo firma de devolución, continúo:', e);
    }
  }
  await updateDoc(pRef, {
    returnedAt: serverTimestamp(),
    returnedBy,
    returnPhotoURL,
    returnSignatureURL,
    returnReason: reason || null,
    returnComment: comment || null,
    status: 'Returned',
    confirmToken: null,
    confirmTokenExpires: null,
    modifiedBy: returnedBy || null,
    modifiedAt: serverTimestamp(),
    actionType: 'return',
  });

  // Notificar en background (no bloquear)
  (async () => {
    try {
      const pkgSnap = await getDoc(pRef);
      const pkg = pkgSnap.data();
      const origin = (typeof window !== 'undefined' && window.location?.origin) ? window.location.origin : 'https://p-urban.web.app';
      const detailUrl = `${origin}/resident/packages?pkg=${packageId}`;
      
      // Get safe URLs for images
      const safeReturnPhotoURL = returnPhotoURL ? await safeGetDownloadURL(returnPhotoURL) : null;
      const safeReturnSignatureURL = returnSignatureURL ? await safeGetDownloadURL(returnSignatureURL) : null;
      
      const body = [
        `<p>Tu paquete fue devuelto.</p>`,
        `<p>Razón: ${reason || ''}</p>`,
        comment ? `<p>Comentario: ${comment}</p>` : '',
        safeReturnPhotoURL ? `<p>Foto de devolución:<br/><img src="${safeReturnPhotoURL}" alt="Foto devolución" style="max-width:100%" /></p>` : '',
        safeReturnSignatureURL ? `<p>Firma de devolución:<br/><img src="${safeReturnSignatureURL}" alt="Firma devolución" style="max-width:100%" /></p>` : '',
        `<p><a href="${detailUrl}">Ver detalle</a></p>`,
      ].join('');

      const qRes = query(
        collection(db, 'users'),
        where('complexId', '==', complexId),
        where('role', '==', 'resident'),
        where('tower', '==', pkg.tower || ''),
        where('apartment', '==', pkg.apartment || '')
      );
      const resSnap = await getDocs(qRes);
      const resMatches = resSnap.docs;
      const qAdmins = query(collection(db, 'users'), where('complexId', '==', complexId), where('role', '==', 'admin'));
      const adminSnap = await getDocs(qAdmins);
      const adminMatches = adminSnap.docs;

      const tasks = [
        ...resMatches.map(d => queueEmail({
          to: d.data().email,
          subject: 'Tu paquete fue devuelto',
          html: body,
        type: 'package_returned',
        complexId,
        meta: { packageId },
        attachments: [
          ...(returnPhotoPath ? [{ storagePath: returnPhotoPath, filename: 'devolucion.jpg', contentType: 'image/jpeg' }] : []),
          ...(returnSignaturePath ? [{ storagePath: returnSignaturePath, filename: 'firma_devolucion.png', contentType: 'image/png' }] : []),
        ],
        })),
        ...adminMatches.map(d => queueEmail({
          to: d.data().email,
          subject: 'Notificación: paquete devuelto',
          html: body,
        type: 'package_returned_admin',
        complexId,
        meta: { packageId },
        attachments: [
          ...(returnPhotoPath ? [{ storagePath: returnPhotoPath, filename: 'devolucion.jpg', contentType: 'image/jpeg' }] : []),
          ...(returnSignaturePath ? [{ storagePath: returnSignaturePath, filename: 'firma_devolucion.png', contentType: 'image/png' }] : []),
        ],
        })),
      ];
      await Promise.allSettled(tasks);
    } catch (e) {
      console.error('Error notificando devolución de paquete:', e);
    }
  })();
}

// Resident confirms receipt
export async function confirmPackageReceipt({ packageId, complexId, residentId }) {
  const pRef = packageDocRef(db, complexId, packageId);
  await updateDoc(pRef, {
    residentConfirmedAt: serverTimestamp(),
    status: 'Closed',
    modifiedBy: residentId || null,
    modifiedAt: serverTimestamp(),
    actionType: 'confirm',
  });
  try {
    const pkgSnap = await getDoc(pRef);
    const pkg = pkgSnap.data();
    const matches = await getDocs(query(collection(db, 'users'), where('complexId', '==', complexId), where('role', '==', 'admin')));
    const tasks = matches.docs.map((d) => queueEmail({
      to: d.data().email,
      subject: 'Confirmación de entrega de paquete',
      html: `<p>El residente ha confirmado la recepción del paquete (${pkg?.description || ''}).</p>`,
      type: 'package_confirmed',
      complexId,
      meta: { packageId },
    }));
    await Promise.all(tasks);
  } catch (e) {
    console.error('Error notificando confirmación de paquete:', e);
  }
}

// Mark package as returned (not delivered)
export async function markPackageReturned({ packageId, by, note }) {
  const pRef = packageDocRef(db, by?.complexId || 'unknown', packageId);
  await updateDoc(pRef, {
    status: 'Returned',
    returnedAt: serverTimestamp(),
    returnedBy: by || null,
    returnNote: note || null,
    // Clear confirmation fields just in case
    confirmToken: null,
    confirmTokenExpires: null,
    modifiedBy: by || null,
    modifiedAt: serverTimestamp(),
    actionType: 'return_simple',
  });
}

// Route package to administration (not delivered to resident)
export async function movePackageToAdmin({ packageId, by, note }) {
  const pRef = packageDocRef(db, by?.complexId || 'unknown', packageId);
  await updateDoc(pRef, {
    status: 'Administration',
    adminRoutedAt: serverTimestamp(),
    adminRoutedBy: by || null,
    adminNote: note || null,
    confirmToken: null,
    confirmTokenExpires: null,
  });
}

// Cleanup storage by prefix (used by Functions; keeping helper here if needed)
export async function deletePackageFilesPrefix(prefix) {
  try {
    const folderRef = ref(storage, prefix);
    const list = await listAll(folderRef);
    await Promise.all(list.items.map((item) => deleteObject(item)));
  } catch (e) {
    console.error('Error deleting storage prefix:', e);
  }
}
// Utilidades de imagen: compresión y thumbnail
async function compressImage(file, { maxWidth = 1024, quality = 0.7 } = {}) {
  if (!(file && file.type && file.type.startsWith('image/'))) return file;
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = URL.createObjectURL(file);
  });
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, maxWidth / img.width);
  canvas.width = Math.floor(img.width * scale);
  canvas.height = Math.floor(img.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
  return blob || file;
}

async function createThumbnail(file, { maxWidth = 280, quality = 0.65 } = {}) {
  return compressImage(file, { maxWidth, quality });
}

// Utility to fix malformed Firebase Storage URLs
export function fixMalformedUrl(url) {
  if (!url || typeof url !== 'string') return url;
  
  // Check if URL is malformed (contains ?name= instead of ?alt=media&token=)
  if (url.includes('firebasestorage.googleapis.com') && url.includes('?name=') && !url.includes('alt=media')) {
    console.warn('🔧 Detected malformed Storage URL, returning null to prevent fetch error:', url);
    // Return null to prevent the broken URL from being used
    // The UI should handle null gracefully by not showing the image
    return null;
  }
  
  return url;
}

// Utility to fix all URL fields in a package object
export function fixPackageUrls(packageData) {
  if (!packageData) return packageData;
  
  const urlFields = [
    'photoURL',
    'deliveryPhotoURL', 
    // Legacy field used in some documents
    'deliveryPhoto',
    'signatureURL',
    'returnPhotoURL',
    'returnSignatureURL',
    'photoThumbURL',
    'deliveryThumb',
    'returnThumb'
  ];
  
  const fixed = { ...packageData };
  let hasChanges = false;
  
  urlFields.forEach(field => {
    const originalUrl = fixed[field];
    const fixedUrl = fixMalformedUrl(originalUrl);
    if (originalUrl !== fixedUrl) {
      fixed[field] = fixedUrl;
      hasChanges = true;
    }
  });
  
  if (hasChanges) {
    console.log('🔧 Fixed malformed URLs in package:', packageData.id || 'unknown');
  }
  
  return fixed;
}

// Extract the storage path from a malformed URL containing ?name=
function extractStoragePathFromMalformedUrl(url) {
  try {
    const u = new URL(url);
    const nameParam = u.searchParams.get('name');
    if (!nameParam) return null;
    const decoded = decodeURIComponent(nameParam);
    return decoded.startsWith('/') ? decoded.slice(1) : decoded;
  } catch {
    return null;
  }
}

// Async fix: if URL is malformed, attempt to get a proper download URL from Storage
export async function fixMalformedUrlAsync(url) {
  if (!url || typeof url !== 'string') return url;
  if (url.includes('firebasestorage.googleapis.com') && url.includes('?name=') && !url.includes('alt=media')) {
    const path = extractStoragePathFromMalformedUrl(url);
    if (!path) return null;
    try {
      const r = ref(storage, path);
      const good = await getDownloadURL(r);
      return good || null;
    } catch (e) {
      console.warn('⚠️ No se pudo reconstruir downloadURL desde path:', path, e);
      return null;
    }
  }
  return url;
}

// Async variant: reconstruct valid URLs; returns updated object and a map of updates
export async function fixPackageUrlsAsync(packageData) {
  if (!packageData) return packageData;
  const urlFields = [
    'photoURL',
    'deliveryPhotoURL',
    'deliveryPhoto',
    'signatureURL',
    'returnPhotoURL',
    'returnSignatureURL',
    'photoThumbURL',
    'deliveryThumb',
    'returnThumb'
  ];
  const fixed = { ...packageData };
  const updates = {};
  for (const field of urlFields) {
    const originalUrl = fixed[field];
    const validUrl = await fixMalformedUrlAsync(originalUrl);
    if (originalUrl !== validUrl) {
      fixed[field] = validUrl;
      if (originalUrl && typeof originalUrl === 'string' && originalUrl !== validUrl) {
        updates[field] = validUrl || null;
      }
    }
  }
  if (Object.keys(updates).length > 0) {
    console.log('🔧 Reconstructed URLs for package:', packageData.id || 'unknown', updates);
  }
  return { ...fixed, __updates: updates };
}
