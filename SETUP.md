# P-Urban — Guía de Configuración y Despliegue

Este documento explica cómo configurar el proyecto de forma segura y reproducible.

## 1. Prerrequisitos

- Node.js 20+
- Firebase CLI (`npm install -g firebase-tools`)
- Cuenta de Firebase con proyecto creado
- (Recomendado) Google Cloud proyecto con reCAPTCHA Enterprise habilitado

## 2. Variables de Entorno (Frontend)

En la raíz del proyecto:

```bash
cp .env.example .env
```

Edita `.env` con tus valores reales:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_FIREBASE_MEASUREMENT_ID=...

VITE_RECAPTCHA_SITE_KEY=tu_site_key_de_recaptcha_enterprise
```

> Nunca commitees `.env` ni archivos con secretos reales.

## 3. Configuración de Cloud Functions (secrets)

Entra a la carpeta `functions` y configura usando `firebase functions:config:set` (recomendado para producción):

```bash
cd functions

# Gmail OAuth2 (preferido)
firebase functions:config:set gmail.client_id="..." \
  gmail.client_secret="..." \
  gmail.refresh_token="..."

firebase functions:config:set email.from="noreply@tu-dominio.com" \
  email.from_name="P-Urban" \
  email.reply_to="soporte@tu-dominio.com"

# reCAPTCHA Enterprise site key (para verificación server-side)
firebase functions:config:set recaptcha.site_key="TU_SITE_KEY_ENTERPRISE"

# (Opcional) SMTP fallback
firebase functions:config:set smtp.user="..." smtp.pass="..." smtp.host="smtp.gmail.com" smtp.port="587"
```

Para desarrollo local también puedes usar `functions/.env` (copia `functions/.env.example`).

## 4. reCAPTCHA Enterprise

- El site key se carga dinámicamente en runtime usando `VITE_RECAPTCHA_SITE_KEY`.
- En el backend (Functions) se usa `recaptcha.site_key` (functions config) o `RECAPTCHA_SITE_KEY` (env).
- El antiguo valor hardcodeado `6LeNeBMs...` fue removido del código fuente.

## 5. Reglas e Índices de Firestore

```bash
# Desplegar reglas
firebase deploy --only firestore:rules

# Desplegar índices
firebase deploy --only firestore:indexes
```

Asegúrate de que los índices compuestos requeridos (reservations, packages, parking_entries, outbox, etc.) estén desplegados.

## 6. Storage Rules

```bash
firebase deploy --only storage
```

## 7. Despliegue

```bash
# Frontend + Hosting
npm run build
firebase deploy --only hosting

# Functions
cd functions
npm run build
cd ..
firebase deploy --only functions
```

O todo junto:

```bash
firebase deploy
```

## 8. Estructura de Email (Outbox)

- Los emails se encolan en la colección `outbox` (o `complexes/{cid}/outbox`).
- Cloud Functions (`processOutboxEmail`, `processOutboxEmailScoped`, `retryFailedEmails`, `processQueuedEmails`) los procesan.
- Usa Gmail OAuth2 cuando está configurado, cae a SMTP si no.

## 9. Problemas comunes

- **"Missing VITE_RECAPTCHA_SITE_KEY"**: Asegúrate de tener la variable en `.env` y reiniciar el dev server.
- **reCAPTCHA falla en Functions**: Configura `recaptcha.site_key` con `firebase functions:config:set`.
- **URLs de Storage rotas** (`?name=` en lugar de `alt=media`): Usa los scripts en `src/scripts/fixStorageUrls.js`.
- **Índices faltantes**: Firestore mostrará links para crearlos; también están declarados en `firestore.indexes.json`.

## 10. Notas de Seguridad

- Las llaves de Firebase web (`apiKey`, etc.) no son secretas por diseño, pero se gestionan por `.env` para consistencia.
- Nunca dejes secrets hardcodeados en el código ni en el historial de git.
- Protege los endpoints de debug/mantenimiento (`/api/debug/*`, migraciones con clave) con secrets fuertes.

## 11. Próximos pasos recomendados después de configurar

1. Verificar que Login + creación de usuarios funcione.
2. Probar flujo completo de paquetería (recibir → entregar con foto/firma → confirmar por residente).
3. Probar reservas de zona + email + validación por QR/código.
4. Publicar noticias y verificar que lleguen los emails + unsubscribe funcione.
5. Correr scripts de diagnóstico/fix si hay paquetes antiguos con URLs rotas.
