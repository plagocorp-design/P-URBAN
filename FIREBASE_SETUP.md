# Firebase Setup Guide for P-Urban

## 1. Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project"
3. Name your project "P-Urban" or similar
4. Enable Google Analytics (optional)
5. Create project

## 2. Enable Authentication

1. In Firebase Console, go to "Authentication"
2. Click "Get started"
3. Go to "Sign-in method" tab
4. Enable "Email/Password" provider
5. Save

## 3. Create Firestore Database

1. In Firebase Console, go to "Firestore Database"
2. Click "Create database"
3. Choose "Start in test mode" (for development)
4. Select a location close to your users
5. Done

## 4. Get Firebase Configuration

1. In Firebase Console, go to Project Settings (gear icon)
2. Scroll down to "Your apps"
3. Click "Web" icon to add a web app
4. Register app with name "P-Urban"
5. Copy the configuration object

## 5. Update Firebase Config

Replace the configuration in `src/config/firebase.js` with your actual Firebase config:

```javascript
const firebaseConfig = {
  apiKey: "your-actual-api-key",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "your-sender-id",
  appId: "your-app-id"
};
```

## 6. Firestore Security Rules (Development)

In Firestore Console, go to "Rules" and use these rules for development:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow read/write access to all documents for authenticated users
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## 7. Production Security Rules

Para producción, aplica reglas estrictas con aislamiento por `complexId`, control de roles y acceso mínimo. Usa esta base y ajústala según tus vistas:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function user() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data;
    }
    function isAuthed() { return request.auth != null; }
    function sameComplex(resourceComplex) { return isAuthed() && user().complexId == resourceComplex; }
    function isAdmin() { return isAuthed() && user().role == 'admin'; }
    function isInstructor() { return isAuthed() && user().role == 'instructor'; }

    // Users: sólo su propio perfil; admin puede leer/escribir todos dentro del mismo complejo
    match /users/{userId} {
      allow read: if isAuthed() && (userId == request.auth.uid || isAdmin() && sameComplex(resource.data.complexId));
      allow update: if isAuthed() && (userId == request.auth.uid || isAdmin() && sameComplex(resource.data.complexId));
      // Crear usuarios sólo por admin dentro de su complejo
      allow create: if isAdmin() && sameComplex(request.resource.data.complexId);
      // Eliminar usuarios sólo admin
      allow delete: if isAdmin() && sameComplex(resource.data.complexId);
    }

    // Complexes: lectura para miembros del complejo, escritura sólo admin
    match /complexes/{complexId} {
      allow read: if isAuthed() && sameComplex(complexId);
      allow write: if isAdmin() && sameComplex(complexId);
    }

    // Zones: lectura para miembros del complejo; escritura sólo admin
    match /zones/{zoneId} {
      allow read: if isAuthed() && sameComplex(resource.data.complexId);
      allow write: if isAdmin() && sameComplex(resource.data.complexId);
    }

    // Reservations: lectura para miembros del complejo; creación y update en mismo complejo
    match /reservations/{reservationId} {
      allow read: if isAuthed() && sameComplex(resource.data.complexId);
      // Crear por cualquier usuario del complejo
      allow create: if isAuthed() && sameComplex(request.resource.data.complexId);
      // Actualizar/cancelar por dueño, admin o instructor (mismo complejo)
      allow update: if isAuthed() && sameComplex(resource.data.complexId) && (
        request.auth.uid == resource.data.userId || isAdmin() || isInstructor()
      );
      // Evita borrar: usa status = 'cancelled' (admin puede borrar si es necesario)
      allow delete: if isAdmin() && sameComplex(resource.data.complexId);
    }

    // News: lectura para miembros del complejo; escritura sólo admin
    match /news/{newsId} {
      allow read: if isAuthed() && sameComplex(resource.data.complexId);
      allow write: if isAdmin() && sameComplex(resource.data.complexId);
    }

    // Outbox (cola de emails): escritura por app dentro del complejo; lectura sólo admin
    match /outbox/{msgId} {
      allow create: if isAuthed() && sameComplex(request.resource.data.complexId);
      allow read, update, delete: if isAdmin() && sameComplex(resource.data.complexId);
    }
  }
}
```

## 8. Test the Setup

1. Start the development server: `npm run dev`
2. Try to access the login page
3. Create a test admin user manually in Firebase Console
4. Test login functionality

## Database Collections Structure

The application uses these Firestore collections:

- `users` - User profiles with role and complex association
- `complexes` - Residential complex information
- `zones` - Common areas/zones for each complex
- `reservations` - Booking records
- `news` - News and announcements per complex

## Required Firestore Indexes

Some queries in P-Urban use compound filters and ordering which require composite indexes in Firestore. If you see an error in the console about missing indexes, click the generated link to auto-create the index.

Recommended indexes to pre-create:

- Reservations by complex, zone and date (Instructor view):
  - Collection: `reservations`
  - Fields: `complexId` Asc, `zoneId` Asc, `date` Asc, `startTime` Asc
- Reservations by complex and date range (Admin view):
  - Collection: `reservations`
  - Fields: `complexId` Asc, `date` Asc, `startTime` Asc
- Resident upcoming reservations:
  - Collection: `reservations`
  - Fields: `complexId` Asc, `userEmail` Asc, `status` Asc, `date` Asc
- Zones by complex (All roles):
  - Collection: `zones`
  - Fields: `complexId` Asc
- Users by complex (Admin):
  - Collection: `users`
  - Fields: `complexId` Asc

### Checklist rápido para publicar reglas e índices

1) Copia las reglas de producción arriba en Firestore Rules y publica.
2) Recorre las vistas: Admin/Reservas, Instructor/Reservas, Resident/Mis Reservas y Reserva Zonas.
3) En la consola del navegador, crea cada índice que aparezca con “Create index”.
4) Pre‑crea los índices listados aquí para evitar bloqueos iniciales.
5) Verifica que las cancelaciones actualizan `status` a `cancelled` en vez de borrar.
6) Verifica que sólo usuarios del mismo `complexId` acceden a datos.

Notes:
- When using `where('date','>=',...)` together with `orderBy('date')`, Firestore requires a composite index including the ordered fields.
- If you use `where('zoneId','in',[...])`, Firestore may still prompt for an index that includes the ordered fields. Prefer filtering zones client-side when `in` causes index limitations, or switch to loading assigned zones first and then query per zone.