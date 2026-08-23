# P-Urban

**Plataforma SaaS de PropTech para propiedad horizontal en Colombia.**

Digitaliza portería, paquetería con cadena de custodia (foto + firma + confirmación del residente), control de parqueaderos, reservas de zonas comunes con instructores y validación por QR/código, noticias con envío de email automático y gestión de usuarios/roles por conjunto.

---

## Estado actual (basado en análisis de código)

- **Etapa**: Piloto / Pre-producción funcional.
- **Módulos más maduros**: Paquetería/Portería (con evidencia fotográfica + firma + confirmación por token), Email (outbox + Cloud Functions + adjuntos), Autenticación + aprovisionamiento de usuarios, Reservas básicas + Zonas, Parking, Noticias.
- **Problema crítico de mantenibilidad**: El código fuente de los dashboards (Admin, Superadmin, Resident, Portero, Instructor, etc.) **no está presente** en `src/components/*`. Solo existen los bundles compilados en `dist/`. Esto es deuda técnica alta.
- **Modelo de datos**: Actualmente usa colecciones raíz con `complexId`. Existe un toggle (`USE_NESTED_COLLECTIONS`) para migrar a subcolecciones bajo `complexes/{cid}/...`. Usar con cuidado.
- **Multi-tenant**: Por `complexId`. Branding por conjunto (slug, logo, color).

---

## Stack

- **Frontend**: React 19 + Vite (rolldown), MUI v7, React Router v7, recharts, xlsx, react-signature-canvas.
- **Backend / Datos**: Firebase (Auth, Firestore, Storage, Hosting).
- **Cloud Functions**: Node 20 + TypeScript + Express (`/api`), nodemailer (Gmail OAuth2 preferente o SMTP), googleapis (reCAPTCHA Enterprise).
- **Email**: Patrón outbox en Firestore + triggers CF + reintentos + unsubscribe por tipo + branding por complejo.
- **Auth**: Email/Password + secondary app para creación de usuarios sin afectar la sesión actual + flujo de first-login.

---

## Puesta en marcha (rápida)

### 1. Variables de entorno (Frontend)

```bash
cp .env.example .env
# Edita .env con tus valores reales de Firebase y reCAPTCHA Enterprise
```

Variables importantes:
- `VITE_FIREBASE_*`
- `VITE_RECAPTCHA_SITE_KEY`

### 2. Variables / Config en Cloud Functions

```bash
cd functions

# Gmail OAuth2 (recomendado)
firebase functions:config:set gmail.client_id="..." gmail.client_secret="..." gmail.refresh_token="..."

firebase functions:config:set email.from="noreply@tu-dominio.com" email.from_name="P-Urban" email.reply_to="soporte@tu-dominio.com"

# reCAPTCHA Enterprise (site key para verificación en backend)
firebase functions:config:set recaptcha.site_key="TU_SITE_KEY_ENTERPRISE"

# (Opcional) SMTP fallback
firebase functions:config:set smtp.user="..." smtp.pass="..." smtp.host="smtp.gmail.com" smtp.port="587"
```

Para desarrollo local también puedes usar `functions/.env` (ver `functions/.env.example`).

### 3. Instalar y correr

```bash
npm install
cd functions && npm install && cd ..

npm run dev
```

### 4. Reglas e índices de Firestore

- Publica las reglas en `firestore.rules` y `storage.rules`.
- Despliega índices: `firebase deploy --only firestore:indexes`.

---

## Arquitectura y Roles

Roles: `superadmin`, `admin`, `instructor`, `portero`, `resident`.

- **Superadmin**: Gestión global de complejos, métricas, migraciones, limpieza, emulación de vistas (sin cambiar permisos reales).
- **Admin**: Todo dentro de su complejo (usuarios, zonas, reservas, noticias, portería, config).
- **Instructor**: Solo reservas de zonas asignadas + validación de asistencia (QR/código).
- **Portero**: Recepción/entrega de paquetes (foto + firma), parking, devolución y archivo.
- **Resident**: Ver noticias, reservar zonas (con términos), confirmar paquetes, ver parking.

Rutas protegidas con `ProtectedRoute` + `ComplexProvider` + `AuthContext`.

---

## Módulos principales (lo que realmente existe y funciona)

1. **Paquetería / Portería** (más maduro)
   - Registro con foto (compresión + thumbnail).
   - Entrega estricta (foto + firma obligatorias) o soft.
   - Confirmación del residente por UI o token público (`/api/packages/:id/confirm?token=...`).
   - Estados: Pending Pickup, Awaiting Confirmation, Delivered, Closed, Returned, Archived, Administration.
   - Notificaciones por email con adjuntos.
   - Retención 30 días + limpieza programada.

2. **Parqueadero**
   - Ingreso/salida con foto.
   - Configuración de tarifas y tiempo libre por complejo.
   - Vistas separadas para portero y residente.

3. **Reservas de Zonas**
   - Zonas con horario, intervalo, capacidad, instructor, términos.
   - Creación de reservas respetando capacidad (chequeo cliente actual).
   - Emails de confirmación/cancelación + QR para validación.
   - Instructor ve solo sus zonas.

4. **Noticias / Comunicación**
   - Publicación + broadcast automático por email a residentes del complejo.
   - Unsubscribe con reCAPTCHA Enterprise por tipo (news / reservations).

5. **Usuarios y Aprovisionamiento**
   - Creación por admin/superadmin vía Cloud Function.
   - Password temporal + email de credenciales + flag `isFirstLogin`.
   - Reset y reenvío de credenciales.

---

## Problemas conocidos / Deuda técnica (importante)

- **Código fuente de UI faltante**: Los componentes reales de los dashboards no están en `src/components`. Solo hay bundles en `dist`. Esto es el riesgo más grande para mantenimiento y evolución.
- Doble modelo de datos (root + nested) con toggle.
- Validación de slots de reserva en cliente (posibles race conditions).
- Site key de reCAPTCHA y configuración de email estaban hardcodeadas o mal gestionadas (se está corrigiendo).
- No hay tests visibles ni pipeline de CI/CD.
- Firebase web config keys estaban en el código fuente (ahora se recomienda usar `.env`).

---

## ¿Qué haría primero? (Prioridades recomendadas)

1. **Seguridad e higiene de secretos** (en progreso)
   - Mover todo a variables de entorno + `firebase functions:config`.
   - Centralizar config de Firebase en `src/config/clientConfig.js`.
   - Remover keys hardcodeadas de scripts y Cloud Functions.

2. **Recuperar o reconstruir el código fuente de los componentes**
   - Actualmente solo existe en `dist/`. Sin esto el proyecto no es mantenible.
   - Opción: restaurar desde control de versiones anterior, o re-implementar basándose en los flujos ya validados.

3. **Estabilizar el modelo de datos**
   - Decidir root vs nested de forma definitiva.
   - Documentar y (si aplica) correr migración una sola vez.

4. **Endurecer lógica de negocio en servidor**
   - Validación de disponibilidad de slots de reserva en backend/CF.
   - Reglas de Firestore más estrictas + tests de reglas.

5. **Documentación y onboarding comercial**
   - README real, guía de despliegue, casos de uso por rol, pricing.

6. **Módulos de monetización**
   - Pagos / cartera, reportes de asamblea, exportación contable.

---

## Scripts útiles

- `src/scripts/generateFakeUsers.js` — datos sintéticos para pruebas.
- `src/scripts/fixStorageUrls.js` — repara URLs malformadas de Storage.
- `src/scripts/runMigration.js` — migraciones de datos.
- `src/scripts/simulateLoad.js` — simulación de carga.

---

## Licencia

Propietario — P-Urban.

---

> **Nota**: Este README fue actualizado tras un análisis exhaustivo del código real (estructura, servicios, Cloud Functions, reglas, índices y bundles). El estado descrito refleja lo que existe y funciona, no promesas de roadmap.
