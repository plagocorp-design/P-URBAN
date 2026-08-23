// Toggle global para escoger el modelo de datos
// false = colecciones raíz (versión organizacional anterior)
// true = subcolecciones bajo complexes/{cid}/...
export const USE_NESTED_COLLECTIONS = false;

import { collection, query, where, doc } from 'firebase/firestore';

// Zonas
export function zonesCollection(db, complexId) {
  return USE_NESTED_COLLECTIONS
    ? collection(db, 'complexes', complexId, 'zones')
    : collection(db, 'zones');
}
export function zonesQuery(db, complexId, ...constraints) {
  const base = zonesCollection(db, complexId);
  return USE_NESTED_COLLECTIONS
    ? query(base, ...constraints)
    : query(base, where('complexId', '==', complexId), ...constraints);
}
export function zoneDocRef(db, complexId, zoneId) {
  return USE_NESTED_COLLECTIONS
    ? doc(db, 'complexes', complexId, 'zones', zoneId)
    : doc(db, 'zones', zoneId);
}

// Reservas
export function reservationsCollection(db, complexId) {
  return USE_NESTED_COLLECTIONS
    ? collection(db, 'complexes', complexId, 'reservations')
    : collection(db, 'reservations');
}
export function reservationsQuery(db, complexId, ...constraints) {
  const base = reservationsCollection(db, complexId);
  return USE_NESTED_COLLECTIONS
    ? query(base, ...constraints)
    : query(base, where('complexId', '==', complexId), ...constraints);
}
export function reservationDocRef(db, complexId, reservationId) {
  return USE_NESTED_COLLECTIONS
    ? doc(db, 'complexes', complexId, 'reservations', reservationId)
    : doc(db, 'reservations', reservationId);
}

// Noticias
export function newsCollection(db, complexId) {
  return USE_NESTED_COLLECTIONS
    ? collection(db, 'complexes', complexId, 'news')
    : collection(db, 'news');
}
export function newsQuery(db, complexId, ...constraints) {
  const base = newsCollection(db, complexId);
  return USE_NESTED_COLLECTIONS
    ? query(base, ...constraints)
    : query(base, where('complexId', '==', complexId), ...constraints);
}
export function newsDocRef(db, complexId, newsId) {
  return USE_NESTED_COLLECTIONS
    ? doc(db, 'complexes', complexId, 'news', newsId)
    : doc(db, 'news', newsId);
}

// Paquetes
export function packagesCollection(db, complexId) {
  return USE_NESTED_COLLECTIONS
    ? collection(db, 'complexes', complexId, 'packages')
    : collection(db, 'packages');
}
export function packagesQuery(db, complexId, ...constraints) {
  const base = packagesCollection(db, complexId);
  return USE_NESTED_COLLECTIONS
    ? query(base, ...constraints)
    : query(base, where('complexId', '==', complexId), ...constraints);
}
export function packageDocRef(db, complexId, packageId) {
  return USE_NESTED_COLLECTIONS
    ? doc(db, 'complexes', complexId, 'packages', packageId)
    : doc(db, 'packages', packageId);
}

// Parqueaderos
export function parkingEntriesCollection(db, complexId) {
  return USE_NESTED_COLLECTIONS
    ? collection(db, 'complexes', complexId, 'parking_entries')
    : collection(db, 'parking_entries');
}
export function parkingEntriesQuery(db, complexId, ...constraints) {
  const base = parkingEntriesCollection(db, complexId);
  return USE_NESTED_COLLECTIONS
    ? query(base, ...constraints)
    : query(base, where('complexId', '==', complexId), ...constraints);
}
export function parkingEntryDocRef(db, complexId, entryId) {
  return USE_NESTED_COLLECTIONS
    ? doc(db, 'complexes', complexId, 'parking_entries', entryId)
    : doc(db, 'parking_entries', entryId);
}

