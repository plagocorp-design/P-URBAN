# Seguridad y Manejo de Secretos — P-Urban

## Principios

1. **Nunca hardcodear secrets reales** en el código fuente ni en el historial de git.
2. Usar variables de entorno para todo lo que sea configurable por ambiente.
3. Para Cloud Functions, preferir `firebase functions:config:set` sobre archivos `.env` en producción.
4. Documentar claramente qué es público (Firebase web config) y qué es secreto (refresh tokens, API keys privadas, etc.).

## Qué es "público" vs "secreto"

### Firebase Web Config (no secreto por diseño)

- `apiKey`, `authDomain`, `projectId`, `storageBucket`, `appId`, `measurementId`
- Estos valores se usan en el cliente para identificar la aplicación Firebase.
- **Aun así**: los manejamos por `.env` para consistencia y para poder rotar entornos fácilmente.

### Secretos reales

- Gmail OAuth2: `client_id`, `client_secret`, `refresh_token`
- SMTP passwords
- reCAPTCHA Enterprise **verification** keys (API key del lado servidor)
- Cualquier clave de admin / migración / debug
- Service account JSON (para scripts locales con Admin SDK)

## Configuración recomendada

### Frontend (Vite)

Archivo: `.env` (nunca commiteado)

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
...
VITE_RECAPTCHA_SITE_KEY=...
```

Código centralizado en:
- `src/config/clientConfig.js`
- `src/config/firebase.js` (usa el anterior)

### Cloud Functions

Usar:

```bash
firebase functions:config:set gmail.client_id="..." gmail.client_secret="..." gmail.refresh_token="..."
firebase functions:config:set recaptcha.site_key="..."
```

Acceder en código:

```ts
const siteKey = (functions.config().recaptcha?.site_key as string) || process.env.RECAPTCHA_SITE_KEY || '';
```

### Scripts locales (fixStorageUrls, runMigration, etc.)

- Preferir **Firebase Admin SDK** con `GOOGLE_APPLICATION_CREDENTIALS`.
- Si se usa client SDK, cargar config desde variables de entorno o `clientConfig.js`, nunca hardcodear.

## Histórico de problemas encontrados

- Site key de reCAPTCHA Enterprise estaba hardcodeada en `functions/src/index.ts`.
- Firebase web config keys estaban directamente en `src/config/firebase.js` y en varios scripts.
- `index.html` intentaba interpolar `%VITE_RECAPTCHA_SITE_KEY%` en un `<script src>` (no funciona de forma confiable en Vite).

Correcciones aplicadas:
- Creación de `.env.example` (raíz y functions).
- `src/config/clientConfig.js` como única fuente de verdad para config de cliente.
- Carga dinámica de reCAPTCHA Enterprise vía `src/utils/recaptcha.js`.
- Remoción de valores hardcodeados en Functions y scripts.
- Actualización de `index.html` para no depender de interpolación en script src.

## Checklist antes de cualquier despliegue

- [ ] No hay API keys, refresh tokens ni passwords en el código.
- [ ] `.env` y `functions/.env` están en `.gitignore`.
- [ ] `firebase functions:config:get` muestra los valores correctos en el proyecto destino.
- [ ] `VITE_*` variables están definidas en el entorno de build (si usas CI/CD).
- [ ] reCAPTCHA Enterprise site key está configurada tanto en frontend como en Functions.
- [ ] Scripts de migración/fix usan ADC o variables de entorno, no keys embebidas.

## Rotación de secretos

- Gmail refresh token comprometido → generar uno nuevo y actualizar con `firebase functions:config:set`.
- reCAPTCHA key comprometida → crear nueva key en Google Cloud y actualizar config + `.env`.
- Firebase web config → no requiere rotación urgente (no es secreto), pero puedes crear un nuevo proyecto si hay abuso.

## Contacto / Dueño de secretos

Definir internamente quién es el responsable de rotar y auditar secretos (normalmente el que administra la cuenta de Google Cloud / Firebase).
