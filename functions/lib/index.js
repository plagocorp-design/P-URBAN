"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanOldPackages = exports.processQueuedEmails = exports.retryFailedEmails = exports.processOutboxEmailScoped = exports.processOutboxEmail = exports.api = void 0;
const functions = require("firebase-functions");
const admin = require("firebase-admin");
const emailService_1 = require("./emailService");
const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const cleanupPackages_1 = require("./cleanupPackages");
Object.defineProperty(exports, "cleanOldPackages", { enumerable: true, get: function () { return cleanupPackages_1.cleanOldPackages; } });
const fixStorageUrls_1 = require("./fixStorageUrls");
const googleapis_1 = require("googleapis");
admin.initializeApp();
// Initialize Express app for API endpoints
const app = express();
app.use(cors({ origin: true }));
app.use(express.json());
// Helper: generar contraseña temporal segura y aleatoria
function generateTempPassword(length = 10) {
    // Genera bytes aleatorios y codifica en base64, filtrando caracteres no alfanuméricos
    const raw = crypto.randomBytes(16).toString('base64');
    const alnum = raw.replace(/[^a-zA-Z0-9]/g, '');
    // Asegura longitud mínima
    return alnum.slice(0, Math.max(length, 8));
}
// Helper: generar slug a partir del nombre
function slugify(input) {
    return (input || '')
        .toString()
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
}
// Middleware to verify authentication and role
const verifyAuth = async (req, res, next) => {
    var _a;
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            res.status(401).json({ error: 'No authorization token provided' });
            return;
        }
        const token = authHeader.split('Bearer ')[1];
        const decodedToken = await admin.auth().verifyIdToken(token);
        // Get user profile from Firestore
        const userDoc = await admin.firestore().collection('users').doc(decodedToken.uid).get();
        if (!userDoc.exists) {
            res.status(404).json({ error: 'User profile not found' });
            return;
        }
        req.user = Object.assign({ uid: decodedToken.uid, role: ((_a = userDoc.data()) === null || _a === void 0 ? void 0 : _a.role) || '' }, userDoc.data());
        next();
    }
    catch (error) {
        console.error('Auth verification error:', error);
        res.status(401).json({ error: 'Invalid token' });
    }
};
// Middleware to verify Super Admin role
const verifySuperAdmin = (req, res, next) => {
    var _a;
    if (((_a = req.user) === null || _a === void 0 ? void 0 : _a.role) !== 'superadmin') {
        res.status(403).json({ error: 'Super Admin access required' });
        return;
    }
    next();
};
// Super Admin API Routes
// GET /api/superadmin/conjuntos - List all complexes
app.get('/api/superadmin/conjuntos', verifyAuth, verifySuperAdmin, async (req, res) => {
    try {
        const complexesSnapshot = await admin.firestore().collection('complexes').get();
        const complexes = complexesSnapshot.docs.map(doc => {
            var _a, _b;
            return (Object.assign(Object.assign({ id: doc.id }, doc.data()), { createdAt: ((_b = (_a = doc.data().createdAt) === null || _a === void 0 ? void 0 : _a.toDate) === null || _b === void 0 ? void 0 : _b.call(_a)) || null }));
        });
        res.json({ complexes });
    }
    catch (error) {
        console.error('Error fetching complexes:', error);
        res.status(500).json({ error: 'Failed to fetch complexes' });
    }
});
// GET /api/superadmin/conjuntos/list - Simple list for dropdown
app.get('/api/superadmin/conjuntos/list', verifyAuth, verifySuperAdmin, async (req, res) => {
    try {
        const complexesSnapshot = await admin.firestore().collection('complexes').get();
        const complexes = complexesSnapshot.docs.map(doc => ({
            id: doc.id,
            name: doc.data().name || doc.id
        }));
        res.json({ complexes });
    }
    catch (error) {
        console.error('Error fetching complex list:', error);
        res.status(500).json({ error: 'Failed to fetch complex list' });
    }
});
// DEBUG: Endpoint para probar envío de email directamente (protegido por secreto)
app.get('/api/debug/send-test', async (req, res) => {
    var _a;
    try {
        const secret = req.query.secret || '';
        const configSecret = (_a = functions.config().debug) === null || _a === void 0 ? void 0 : _a.secret;
        if (!configSecret || secret !== configSecret) {
            res.status(403).json({ error: 'Unauthorized' });
            return;
        }
        const to = req.query.to || process.env.REPLY_TO || process.env.FROM_EMAIL || 'plago1806@gmail.com';
        const brand = { name: process.env.FROM_NAME || 'P-Urban' };
        const emailData = {
            to,
            subject: 'Prueba de envío P-Urban',
            html: `<p>Este es un correo de prueba enviado desde Firebase Functions con OAuth2/SMTP.</p>`,
            type: 'test',
            complexId: 'debug',
            meta: { brand }
        };
        await (0, emailService_1.sendEmail)(emailData);
        res.json({ ok: true, to });
    }
    catch (error) {
        console.error('Debug send-test error:', error);
        res.status(500).json({ error: (error === null || error === void 0 ? void 0 : error.message) || 'Failed to send test email' });
    }
});
// DEBUG: Ejecuta reparación global de URLs de Storage (protegido por secreto)
app.post('/api/debug/fix-storage-urls', async (req, res) => {
    var _a;
    try {
        const secret = req.query.secret || '';
        const configSecret = ((_a = functions.config().debug) === null || _a === void 0 ? void 0 : _a.secret) || process.env.DEBUG_SECRET;
        if (!configSecret || secret !== configSecret) {
            res.status(403).json({ error: 'Unauthorized' });
            return;
        }
        const startedAt = new Date().toISOString();
        const result = await (0, fixStorageUrls_1.runFixStorageUrls)();
        res.json({
            message: 'Storage URL audit completed (debug)',
            startedAt,
            finishedAt: new Date().toISOString(),
            checked: result.checked,
            updated: result.updated,
            errors: result.errors,
        });
    }
    catch (error) {
        console.error('Debug fix-storage-urls error:', error);
        res.status(500).json({ error: (error === null || error === void 0 ? void 0 : error.message) || 'Failed to fix storage URLs' });
    }
});
// DEBUG: Normaliza complexId faltante en colecciones clave (protegido por secreto)
app.post('/api/debug/fix-missing-complex-id', async (req, res) => {
    var _a;
    try {
        const secret = req.query.secret || '';
        const configSecret = ((_a = functions.config().debug) === null || _a === void 0 ? void 0 : _a.secret) || process.env.DEBUG_SECRET;
        if (!configSecret || secret !== configSecret) {
            res.status(403).json({ error: 'Unauthorized' });
            return;
        }
        const db = admin.firestore();
        async function fixTopLevel(collectionName) {
            var _a;
            const snap = await db.collection(collectionName).get();
            let checked = 0;
            let updated = 0;
            for (const docSnap of snap.docs) {
                checked++;
                const data = docSnap.data();
                const hasComplex = !!(data === null || data === void 0 ? void 0 : data.complexId);
                if (hasComplex)
                    continue;
                let complexId;
                const createdBy = data === null || data === void 0 ? void 0 : data.createdBy;
                const userId = data === null || data === void 0 ? void 0 : data.userId;
                const candidateUid = createdBy || userId;
                if (candidateUid) {
                    const userDoc = await db.collection('users').doc(candidateUid).get();
                    complexId = (_a = userDoc.data()) === null || _a === void 0 ? void 0 : _a.complexId;
                }
                if (complexId) {
                    await docSnap.ref.update({ complexId });
                    updated++;
                }
            }
            return { collectionName, checked, updated };
        }
        async function fixNestedZones() {
            var _a;
            const snap = await db.collectionGroup('zones').get();
            let checked = 0;
            let updated = 0;
            for (const docSnap of snap.docs) {
                checked++;
                const data = docSnap.data();
                if (data === null || data === void 0 ? void 0 : data.complexId)
                    continue;
                let parentCid;
                try {
                    parentCid = (_a = docSnap.ref.parent.parent) === null || _a === void 0 ? void 0 : _a.id;
                }
                catch (_b) { }
                if (parentCid) {
                    await docSnap.ref.update({ complexId: parentCid });
                    updated++;
                }
            }
            return { collectionName: 'complexes/*/zones', checked, updated };
        }
        async function fixNested(collectionGroupName) {
            var _a;
            const snap = await db.collectionGroup(collectionGroupName).get();
            let checked = 0;
            let updated = 0;
            for (const docSnap of snap.docs) {
                checked++;
                const data = docSnap.data();
                if (data === null || data === void 0 ? void 0 : data.complexId)
                    continue;
                let parentCid;
                try {
                    parentCid = (_a = docSnap.ref.parent.parent) === null || _a === void 0 ? void 0 : _a.id;
                }
                catch (_b) { }
                if (parentCid) {
                    await docSnap.ref.update({ complexId: parentCid });
                    updated++;
                }
            }
            return { collectionName: `complexes/*/${collectionGroupName}`, checked, updated };
        }
        const startedAt = new Date().toISOString();
        const results = [];
        // Top-level collections
        for (const coll of ['zones', 'news', 'reservations', 'packages', 'parking_entries']) {
            results.push(await fixTopLevel(coll));
        }
        // Nested collections via collection group
        results.push(await fixNestedZones());
        for (const cg of ['news', 'reservations', 'packages', 'parking_entries']) {
            results.push(await fixNested(cg));
        }
        res.json({
            message: 'Fix missing complexId completed (debug)',
            startedAt,
            finishedAt: new Date().toISOString(),
            results,
        });
    }
    catch (error) {
        console.error('Debug fix-missing-complex-id error:', error);
        res.status(500).json({ error: (error === null || error === void 0 ? void 0 : error.message) || 'Failed to fix missing complexId' });
    }
});
// PUBLIC: Confirmar recepción de paquete vía token (sin autenticación)
app.get('/api/packages/:id/confirm', async (req, res) => {
    var _a, _b;
    try {
        const packageId = req.params.id;
        const token = req.query.token || '';
        if (!packageId || !token) {
            res.status(400).json({ error: 'Parámetros inválidos' });
            return;
        }
        const pkgRef = admin.firestore().collection('packages').doc(packageId);
        const snap = await pkgRef.get();
        if (!snap.exists) {
            res.status(404).json({ error: 'Paquete no encontrado' });
            return;
        }
        const data = snap.data();
        const stored = (data === null || data === void 0 ? void 0 : data.confirmToken) || '';
        const expires = (data === null || data === void 0 ? void 0 : data.confirmTokenExpires) ? ((_b = (_a = new Date(data.confirmTokenExpires)).getTime) === null || _b === void 0 ? void 0 : _b.call(_a)) || Number(data.confirmTokenExpires) : 0;
        const now = Date.now();
        if (!stored || stored !== token) {
            res.status(403).json({ error: 'Token inválido' });
            return;
        }
        if (expires && now > expires) {
            res.status(410).json({ error: 'Token expirado' });
            return;
        }
        await pkgRef.update({
            status: 'Closed',
            residentConfirmedAt: admin.firestore.FieldValue.serverTimestamp(),
            confirmToken: null,
            confirmTokenExpires: null,
        });
        res.json({ ok: true, id: packageId });
    }
    catch (error) {
        console.error('Error confirming package via token:', error);
        res.status(500).json({ error: 'Error interno' });
    }
});
// PUBLIC: Obtener branding por slug de conjunto
app.get('/api/public/brand/:slug', async (req, res) => {
    try {
        const slug = (req.params.slug || '').toString();
        if (!slug) {
            res.status(400).json({ error: 'Missing slug' });
            return;
        }
        const snap = await admin.firestore().collection('complexes').where('slug', '==', slug).limit(1).get();
        if (snap.empty) {
            res.status(404).json({ error: 'Not found' });
            return;
        }
        const doc = snap.docs[0];
        const data = doc.data();
        const brand = {
            name: (data === null || data === void 0 ? void 0 : data.name) || 'P-Urban',
            logoUrl: (data === null || data === void 0 ? void 0 : data.logoUrl) || '',
            primaryColor: (data === null || data === void 0 ? void 0 : data.primaryColor) || '#4A90E2',
            slug: (data === null || data === void 0 ? void 0 : data.slug) || slug,
        };
        res.json({ brand });
    }
    catch (error) {
        console.error('Error fetching public brand:', error);
        res.status(500).json({ error: 'Failed to fetch brand' });
    }
});
// Helper: verificar reCAPTCHA Enterprise (API key o ADC)
async function verifyRecaptchaEnterprise(token, action) {
    var _a, _b, _c, _d, _e;
    const siteKey = '6LeNeBMsAAAAAP5YJorzkY7zVfDZ0H1a6kBiuL5R';
    const projectId = process.env.GCLOUD_PROJECT || 'p-urban';
    const requestBody = {
        event: {
            token,
            expectedAction: action || 'UNSUBSCRIBE',
            siteKey,
        },
    };
    const apiKey = ((_a = functions.config().recaptcha) === null || _a === void 0 ? void 0 : _a.api_key) || process.env.RECAPTCHA_API_KEY || '';
    let data = null;
    if (apiKey) {
        const url = `https://recaptchaenterprise.googleapis.com/v1/projects/${projectId}/assessments?key=${apiKey}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody),
        });
        if (!response.ok) {
            const text = await response.text();
            throw new Error(`reCAPTCHA verify via API key failed: ${response.status} ${text}`);
        }
        data = await response.json();
    }
    else {
        const auth = new googleapis_1.google.auth.GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] });
        const recaptchaenterprise = googleapis_1.google.recaptchaenterprise({ version: 'v1', auth });
        const resp = await recaptchaenterprise.projects.assessments.create({
            parent: `projects/${projectId}`,
            requestBody,
        });
        data = resp.data;
    }
    const valid = !!((_b = data === null || data === void 0 ? void 0 : data.tokenProperties) === null || _b === void 0 ? void 0 : _b.valid);
    const score = Number((_d = (_c = data === null || data === void 0 ? void 0 : data.riskAnalysis) === null || _c === void 0 ? void 0 : _c.score) !== null && _d !== void 0 ? _d : 0);
    const reasons = ((_e = data === null || data === void 0 ? void 0 : data.riskAnalysis) === null || _e === void 0 ? void 0 : _e.reasons) || [];
    const ok = valid && score >= 0.3; // default threshold
    return { ok, valid, score, reasons, tokenProperties: (data === null || data === void 0 ? void 0 : data.tokenProperties) || {} };
}
// PUBLIC: Unsubscribe vía backend (valida reCAPTCHA y actualiza Firestore con admin)
app.post('/api/public/unsubscribe', async (req, res) => {
    try {
        const { userId, token, type = 'news', captchaToken } = req.body || {};
        if (!userId || !token || !captchaToken) {
            res.status(400).json({ error: 'Parámetros incompletos' });
            return;
        }
        // Verificar reCAPTCHA
        const recap = await verifyRecaptchaEnterprise(captchaToken, 'UNSUBSCRIBE');
        if (!recap.ok) {
            res.status(403).json({ error: 'Verificación reCAPTCHA no aprobada', recap });
            return;
        }
        // Validar token sencillo (igual que en frontend)
        const expectedToken = Buffer.from(`${userId}-${type}-unsubscribe`).toString('base64');
        if (token !== expectedToken) {
            res.status(403).json({ error: 'Token de cancelación inválido' });
            return;
        }
        const userRef = admin.firestore().collection('users').doc(userId);
        const snap = await userRef.get();
        if (!snap.exists) {
            res.status(404).json({ error: 'Usuario no encontrado' });
            return;
        }
        const userData = snap.data();
        const updateData = {};
        if (type === 'news') {
            updateData.emailPreferences = Object.assign(Object.assign({}, ((userData === null || userData === void 0 ? void 0 : userData.emailPreferences) || {})), { news: false });
        }
        else if (type === 'reservations') {
            updateData.emailPreferences = Object.assign(Object.assign({}, ((userData === null || userData === void 0 ? void 0 : userData.emailPreferences) || {})), { reservations: false });
        }
        else {
            updateData.emailPreferences = { news: false, reservations: false, system: true };
        }
        await userRef.update(updateData);
        res.json({ ok: true, email: (userData === null || userData === void 0 ? void 0 : userData.email) || '', recap });
    }
    catch (error) {
        console.error('Error backend unsubscribe:', error);
        res.status(500).json({ error: (error === null || error === void 0 ? void 0 : error.message) || 'Error interno procesando cancelación' });
    }
});
// PUBLIC: Verificar token de reCAPTCHA Enterprise
app.post('/api/recaptcha/verify', async (req, res) => {
    var _a, _b, _c, _d, _e;
    try {
        const { token, action } = req.body || {};
        if (!token) {
            res.status(400).json({ error: 'Falta token de reCAPTCHA' });
            return;
        }
        const siteKey = '6LeNeBMsAAAAAP5YJorzkY7zVfDZ0H1a6kBiuL5R';
        const projectId = process.env.GCLOUD_PROJECT || 'p-urban';
        const requestBody = {
            event: {
                token,
                expectedAction: action || 'UNSUBSCRIBE',
                siteKey,
            },
        };
        // Intento 1: usar API key si está configurada
        const apiKey = ((_a = functions.config().recaptcha) === null || _a === void 0 ? void 0 : _a.api_key) || process.env.RECAPTCHA_API_KEY || '';
        let data = null;
        if (apiKey) {
            const url = `https://recaptchaenterprise.googleapis.com/v1/projects/${projectId}/assessments?key=${apiKey}`;
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody),
            });
            if (!response.ok) {
                const text = await response.text();
                console.error('reCAPTCHA verify via API key failed:', response.status, text);
                res.status(502).json({ error: 'Falló la verificación de reCAPTCHA (apiKey)', status: response.status, details: text });
                return;
            }
            data = await response.json();
        }
        else {
            // Intento 2: usar credenciales del servicio (ADC) con googleapis
            try {
                const auth = new googleapis_1.google.auth.GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] });
                const recaptchaenterprise = googleapis_1.google.recaptchaenterprise({ version: 'v1', auth });
                const resp = await recaptchaenterprise.projects.assessments.create({
                    parent: `projects/${projectId}`,
                    requestBody,
                });
                data = resp.data;
            }
            catch (err) {
                console.error('reCAPTCHA verify via GoogleAuth failed:', err);
                res.status(502).json({ error: 'Falló la verificación de reCAPTCHA (ADC)', details: (err === null || err === void 0 ? void 0 : err.message) || String(err) });
                return;
            }
        }
        const valid = !!((_b = data === null || data === void 0 ? void 0 : data.tokenProperties) === null || _b === void 0 ? void 0 : _b.valid);
        const score = Number((_d = (_c = data === null || data === void 0 ? void 0 : data.riskAnalysis) === null || _c === void 0 ? void 0 : _c.score) !== null && _d !== void 0 ? _d : 0);
        const reasons = ((_e = data === null || data === void 0 ? void 0 : data.riskAnalysis) === null || _e === void 0 ? void 0 : _e.reasons) || [];
        const threshold = Number(req.query.threshold || 0.3);
        const passed = valid && score >= threshold;
        res.json({
            ok: passed,
            valid,
            score,
            threshold,
            reasons,
            tokenProperties: (data === null || data === void 0 ? void 0 : data.tokenProperties) || {},
        });
    }
    catch (error) {
        console.error('Error verificando reCAPTCHA:', error);
        res.status(500).json({ error: (error === null || error === void 0 ? void 0 : error.message) || 'Error interno verificando reCAPTCHA' });
    }
});
// Admin & Super Admin: Create user without affecting current session
app.post('/api/admin/users/create', verifyAuth, async (req, res) => {
    try {
        const requester = req.user;
        if (!requester || !['admin', 'superadmin'].includes(requester.role)) {
            res.status(403).json({ error: 'Admin access required' });
            return;
        }
        const { email, name, role } = req.body;
        if (!email) {
            res.status(400).json({ error: 'Email is required' });
            return;
        }
        const tempPassword = generateTempPassword(12);
        const userRecord = await admin.auth().createUser({
            email,
            password: tempPassword,
            displayName: name || email.split('@')[0],
        });
        const targetComplexId = requester.role === 'superadmin' ? (req.body.complexId || requester.complexId) : requester.complexId;
        const userDoc = {
            uid: userRecord.uid,
            email,
            name: name || email.split('@')[0],
            role: role || 'resident',
            complexId: targetComplexId,
            tempPassword,
            isFirstLogin: true,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        };
        await admin.firestore().collection('users').doc(userRecord.uid).set(userDoc, { merge: true });
        // Server-side: enviar credenciales por correo para mayor confiabilidad
        try {
            const complexDoc = await admin.firestore().collection('complexes').doc(targetComplexId).get();
            const complexData = complexDoc.exists ? complexDoc.data() : {};
            const brand = {
                name: (complexData === null || complexData === void 0 ? void 0 : complexData.name) || 'P-Urban',
                primaryColor: (complexData === null || complexData === void 0 ? void 0 : complexData.primaryColor) || '#4A90E2',
                logoUrl: (complexData === null || complexData === void 0 ? void 0 : complexData.logoUrl) || '',
            };
            const loginUrl = process.env.LOGIN_URL || 'https://p-urban.web.app/login';
            const html = emailService_1.emailTemplates.userCredentials({
                email,
                tempPassword,
                complexName: (complexData === null || complexData === void 0 ? void 0 : complexData.name) || 'P-Urban',
                loginUrl,
            });
            const data = {
                to: email,
                subject: 'Credenciales de acceso',
                html,
                type: 'user_credentials',
                complexId: targetComplexId,
                meta: { brand },
            };
            await (0, emailService_1.sendEmail)(data);
            console.log(`Credenciales enviadas a ${email}`);
        }
        catch (mailErr) {
            console.error('Error enviando credenciales por correo:', mailErr);
            // No interrumpir respuesta al cliente si el envío falla
        }
        res.json({ uid: userRecord.uid, tempPassword });
    }
    catch (error) {
        console.error('Error creating user by admin:', error);
        const code = (error === null || error === void 0 ? void 0 : error.code) || 'unknown';
        const status = code === 'auth/email-already-exists' ? 409 : code === 'auth/invalid-email' ? 400 : 500;
        res.status(status).json({ error: 'Failed to create user', code });
    }
});
// Admin & Super Admin: Resetear contraseña temporal y reenviar credenciales
app.post('/api/admin/users/reset-temp', verifyAuth, async (req, res) => {
    try {
        const requester = req.user;
        if (!requester || !['admin', 'superadmin'].includes(requester.role)) {
            res.status(403).json({ error: 'Admin access required' });
            return;
        }
        const { uid, email, complexId } = req.body;
        if (!uid && !email) {
            res.status(400).json({ error: 'uid or email is required' });
            return;
        }
        // Resolver UID por email si es necesario
        let targetUid = uid;
        let targetEmail = email;
        if (!targetUid && targetEmail) {
            try {
                const userRec = await admin.auth().getUserByEmail(targetEmail);
                targetUid = userRec.uid;
            }
            catch (e) {
                res.status(404).json({ error: 'User not found by email' });
                return;
            }
        }
        // Generar nueva contraseña temporal y actualizar en Firebase Auth
        const tempPassword = generateTempPassword(12);
        await admin.auth().updateUser(targetUid, { password: tempPassword });
        // Determinar complejo objetivo
        const targetComplexId = requester.role === 'superadmin' ? (complexId || requester.complexId) : requester.complexId;
        // Actualizar documento del usuario en Firestore
        const userRef = admin.firestore().collection('users').doc(targetUid);
        await userRef.set({ tempPassword, isFirstLogin: true, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
        // Enviar correo con nuevas credenciales
        try {
            const complexDoc = await admin.firestore().collection('complexes').doc(targetComplexId).get();
            const complexData = complexDoc.exists ? complexDoc.data() : {};
            const brand = {
                name: (complexData === null || complexData === void 0 ? void 0 : complexData.name) || 'P-Urban',
                primaryColor: (complexData === null || complexData === void 0 ? void 0 : complexData.primaryColor) || '#4A90E2',
                logoUrl: (complexData === null || complexData === void 0 ? void 0 : complexData.logoUrl) || '',
            };
            const loginUrl = process.env.LOGIN_URL || 'https://p-urban.web.app/login';
            const html = emailService_1.emailTemplates.userCredentials({
                email: targetEmail || req.body.email || '',
                tempPassword,
                complexName: (complexData === null || complexData === void 0 ? void 0 : complexData.name) || 'P-Urban',
                loginUrl,
            });
            const data = {
                to: targetEmail || req.body.email || '',
                subject: 'Tus nuevas credenciales temporales',
                html,
                type: 'user_credentials_resend',
                complexId: targetComplexId,
                meta: { brand, userId: targetUid },
            };
            await (0, emailService_1.sendEmail)(data);
            console.log(`Credenciales temporales reenviadas a ${targetEmail}`);
        }
        catch (mailErr) {
            console.error('Error enviando credenciales por correo (reset-temp):', mailErr);
            // No bloquear respuesta si el correo falla
        }
        res.json({ uid: targetUid, tempPassword });
    }
    catch (error) {
        console.error('Error resetting temp password:', error);
        const code = (error === null || error === void 0 ? void 0 : error.code) || 'unknown';
        const status = code === 'auth/user-not-found' ? 404 : 500;
        res.status(status).json({ error: 'Failed to reset temp password', code });
    }
});
// GET /api/superadmin/conjuntos/:id - Get specific complex details
app.get('/api/superadmin/conjuntos/:id', verifyAuth, verifySuperAdmin, async (req, res) => {
    var _a, _b, _c;
    try {
        const complexId = req.params.id;
        const complexDoc = await admin.firestore().collection('complexes').doc(complexId).get();
        if (!complexDoc.exists) {
            return res.status(404).json({ error: 'Complex not found' });
        }
        const complexData = Object.assign(Object.assign({ id: complexDoc.id }, complexDoc.data()), { createdAt: ((_c = (_b = (_a = complexDoc.data()) === null || _a === void 0 ? void 0 : _a.createdAt) === null || _b === void 0 ? void 0 : _b.toDate) === null || _c === void 0 ? void 0 : _c.call(_b)) || null });
        return res.json({ complex: complexData });
    }
    catch (error) {
        console.error('Error fetching complex:', error);
        return res.status(500).json({ error: 'Failed to fetch complex' });
    }
});
// POST /api/superadmin/conjuntos - Create new complex
app.post('/api/superadmin/conjuntos', verifyAuth, verifySuperAdmin, async (req, res) => {
    try {
        const { name, contactEmail, address, logoUrl, primaryColor } = req.body;
        if (!name) {
            return res.status(400).json({ error: 'Complex name is required' });
        }
        const complexData = {
            name,
            slug: slugify(name),
            contactEmail: contactEmail || '',
            address: address || '',
            logoUrl: logoUrl || '',
            terms: '',
            emailNotifications: true,
            allowCancellations: true,
            cancellationHours: 2,
            maxReservationsPerUser: 0,
            primaryColor: primaryColor || '#4A90E2',
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            createdBy: req.user.uid
        };
        const docRef = await admin.firestore().collection('complexes').add(complexData);
        return res.status(201).json({
            id: docRef.id,
            message: 'Complex created successfully',
            complex: Object.assign({ id: docRef.id }, complexData)
        });
    }
    catch (error) {
        console.error('Error creating complex:', error);
        return res.status(500).json({ error: 'Failed to create complex' });
    }
});
// PUT /api/superadmin/conjuntos/:id - Update complex
app.put('/api/superadmin/conjuntos/:id', verifyAuth, verifySuperAdmin, async (req, res) => {
    try {
        const complexId = req.params.id;
        const updateData = req.body;
        // Remove fields that shouldn't be updated directly
        delete updateData.id;
        delete updateData.createdAt;
        delete updateData.createdBy;
        // Add update timestamp
        updateData.updatedAt = admin.firestore.FieldValue.serverTimestamp();
        updateData.updatedBy = req.user.uid;
        // Generar slug automáticamente si cambia el nombre y no se envía slug
        if (typeof updateData.name === 'string' && !updateData.slug) {
            updateData.slug = slugify(updateData.name);
        }
        await admin.firestore().collection('complexes').doc(complexId).update(updateData);
        res.json({
            message: 'Complex updated successfully',
            id: complexId
        });
    }
    catch (error) {
        console.error('Error updating complex:', error);
        res.status(500).json({ error: 'Failed to update complex' });
    }
});
// DELETE /api/superadmin/conjuntos/:id - Delete complex
app.delete('/api/superadmin/conjuntos/:id', verifyAuth, verifySuperAdmin, async (req, res) => {
    try {
        const complexId = req.params.id;
        // Check if complex exists
        const complexDoc = await admin.firestore().collection('complexes').doc(complexId).get();
        if (!complexDoc.exists) {
            return res.status(404).json({ error: 'Complex not found' });
        }
        // TODO: Add validation to prevent deletion if complex has active users/data
        // For now, we'll allow deletion but this should be enhanced in production
        await admin.firestore().collection('complexes').doc(complexId).delete();
        return res.json({
            message: 'Complex deleted successfully',
            id: complexId
        });
    }
    catch (error) {
        console.error('Error deleting complex:', error);
        return res.status(500).json({ error: 'Failed to delete complex' });
    }
});
// GET /api/superadmin/global-metrics - Global system metrics
app.get('/api/superadmin/global-metrics', verifyAuth, verifySuperAdmin, async (req, res) => {
    try {
        const db = admin.firestore();
        // Get total complexes
        const complexesSnapshot = await db.collection('complexes').get();
        const totalComplexes = complexesSnapshot.size;
        // Get total users
        const usersSnapshot = await db.collection('users').get();
        const totalUsers = usersSnapshot.size;
        // Get total reservations
        const reservationsSnapshot = await db.collection('reservations').get();
        const totalReservations = reservationsSnapshot.size;
        // Get total zones
        const zonesSnapshot = await db.collection('zones').get();
        const totalZones = zonesSnapshot.size;
        // Calculate active reservations (future dates)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const activeReservations = reservationsSnapshot.docs.filter(doc => {
            var _a, _b;
            const reservationDate = (_b = (_a = doc.data().date) === null || _a === void 0 ? void 0 : _a.toDate) === null || _b === void 0 ? void 0 : _b.call(_a);
            return reservationDate && reservationDate >= today && doc.data().status !== 'cancelled';
        }).length;
        const metrics = {
            totalComplexes,
            totalUsers,
            totalReservations,
            totalZones,
            activeReservations,
            lastUpdated: new Date().toISOString()
        };
        res.json({ metrics });
    }
    catch (error) {
        console.error('Error fetching global metrics:', error);
        res.status(500).json({ error: 'Failed to fetch global metrics' });
    }
});
// Export the API as a Firebase Function
exports.api = functions.https.onRequest(app);
/**
 * Cloud Function that processes outbox emails
 * Triggered when a new document is created in the 'outbox' collection
 */
exports.processOutboxEmail = functions
    .region('us-central1')
    // Limitar concurrencia para evitar throttling del proveedor SMTP
    .runWith({ memory: '256MB', timeoutSeconds: 120, minInstances: 1, maxInstances: 10 })
    .firestore
    .document('outbox/{emailId}')
    .onCreate(async (snap, context) => {
    const emailData = snap.data();
    const emailId = context.params.emailId;
    try {
        console.log(`Processing email ${emailId}:`, emailData);
        // Send the email
        await (0, emailService_1.sendEmail)(emailData);
        // Mark as processed
        await snap.ref.update({
            status: 'sent',
            sentAt: admin.firestore.FieldValue.serverTimestamp(),
            processedAt: admin.firestore.FieldValue.serverTimestamp()
        });
        console.log(`Email ${emailId} sent successfully`);
    }
    catch (error) {
        console.error(`Error processing email ${emailId}:`, error);
        // Mark as failed
        await snap.ref.update({
            status: 'failed',
            error: error instanceof Error ? error.message : String(error),
            processedAt: admin.firestore.FieldValue.serverTimestamp(),
            retryCount: admin.firestore.FieldValue.increment(1)
        });
        // Optionally, you can implement retry logic here
        // For now, we'll just log the error
    }
});
/**
 * Cloud Function that processes outbox emails for multi-tenant subcollection
 * Triggered when a new document is created in 'complexes/{cid}/outbox/{emailId}'
 */
exports.processOutboxEmailScoped = functions
    .region('us-central1')
    .runWith({ memory: '256MB', timeoutSeconds: 120, minInstances: 1, maxInstances: 10 })
    .firestore
    .document('complexes/{cid}/outbox/{emailId}')
    .onCreate(async (snap, context) => {
    const emailData = snap.data();
    const emailId = context.params.emailId;
    try {
        console.log(`Processing scoped email ${emailId} for complex ${context.params.cid}:`, emailData);
        // Send the email
        await (0, emailService_1.sendEmail)(emailData);
        // Mark as processed
        await snap.ref.update({
            status: 'sent',
            sentAt: admin.firestore.FieldValue.serverTimestamp(),
            processedAt: admin.firestore.FieldValue.serverTimestamp()
        });
        console.log(`Scoped email ${emailId} sent successfully`);
    }
    catch (error) {
        console.error(`Error processing scoped email ${emailId}:`, error);
        // Mark as failed
        await snap.ref.update({
            status: 'failed',
            error: error instanceof Error ? error.message : String(error),
            processedAt: admin.firestore.FieldValue.serverTimestamp(),
            retryCount: admin.firestore.FieldValue.increment(1)
        });
    }
});
/**
 * Scheduled function to retry failed emails (runs every hour)
 */
exports.retryFailedEmails = functions
    .region('us-central1')
    .runWith({ memory: '256MB', timeoutSeconds: 120, minInstances: 0, maxInstances: 2 })
    .pubsub
    .schedule('every 5 minutes')
    .timeZone('America/Bogota')
    .onRun(async (context) => {
    const db = admin.firestore();
    // Get failed emails (root collection)
    const failedRoot = await db.collection('outbox')
        .where('status', '==', 'failed')
        .where('retryCount', '<', 3)
        .limit(10)
        .get();
    // And failed emails across all tenant subcollections
    const failedScoped = await db.collectionGroup('outbox')
        .where('status', '==', 'failed')
        .where('retryCount', '<', 3)
        .limit(20)
        .get();
    const allDocs = [...failedRoot.docs, ...failedScoped.docs];
    const promises = allDocs.map(async (doc) => {
        const emailData = doc.data();
        try {
            await (0, emailService_1.sendEmail)(emailData);
            await doc.ref.update({
                status: 'sent',
                sentAt: admin.firestore.FieldValue.serverTimestamp(),
                processedAt: admin.firestore.FieldValue.serverTimestamp()
            });
            console.log(`Retry successful for email ${doc.id}`);
        }
        catch (error) {
            console.error(`Retry failed for email ${doc.id}:`, error);
            await doc.ref.update({
                error: error instanceof Error ? error.message : String(error),
                processedAt: admin.firestore.FieldValue.serverTimestamp(),
                retryCount: admin.firestore.FieldValue.increment(1)
            });
        }
    });
    await Promise.all(promises);
    console.log(`Processed ${allDocs.length} failed emails`);
});
/**
 * Scheduled function to process queued emails that weren't picked by onCreate
 * (e.g., due to cold start or temporary outage). Runs every 5 minutes.
 */
exports.processQueuedEmails = functions
    .region('us-central1')
    .runWith({ memory: '256MB', timeoutSeconds: 120, minInstances: 0, maxInstances: 2 })
    .pubsub
    .schedule('every 5 minutes')
    .timeZone('America/Bogota')
    .onRun(async () => {
    const db = admin.firestore();
    const cutoff = admin.firestore.Timestamp.fromMillis(Date.now() - 60 * 1000); // >1min
    const queuedRoot = await db.collection('outbox')
        .where('status', '==', 'queued')
        .where('createdAt', '<', cutoff)
        .limit(20)
        .get();
    const queuedScoped = await db.collectionGroup('outbox')
        .where('status', '==', 'queued')
        .where('createdAt', '<', cutoff)
        .limit(40)
        .get();
    const tasks = [...queuedRoot.docs, ...queuedScoped.docs].map(async (docSnap) => {
        const emailData = docSnap.data();
        try {
            await (0, emailService_1.sendEmail)(emailData);
            await docSnap.ref.update({
                status: 'sent',
                sentAt: admin.firestore.FieldValue.serverTimestamp(),
                processedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            console.log(`Processed queued email ${docSnap.id}`);
        }
        catch (error) {
            console.error(`Failed to process queued email ${docSnap.id}:`, error);
            await docSnap.ref.update({
                status: 'failed',
                error: error instanceof Error ? error.message : String(error),
                processedAt: admin.firestore.FieldValue.serverTimestamp(),
                retryCount: admin.firestore.FieldValue.increment(1),
            });
        }
    });
    await Promise.all(tasks);
});
// Admin-only maintenance endpoint: Fix malformed Firebase Storage URLs
// POST /api/superadmin/tools/fix-storage-urls
app.post('/api/superadmin/tools/fix-storage-urls', verifyAuth, verifySuperAdmin, async (req, res) => {
    try {
        const startedAt = new Date().toISOString();
        const result = await (0, fixStorageUrls_1.runFixStorageUrls)();
        res.json({
            message: 'Storage URL audit completed',
            startedAt,
            finishedAt: new Date().toISOString(),
            checked: result.checked,
            updated: result.updated,
            errors: result.errors,
        });
    }
    catch (error) {
        console.error('Error fixing storage URLs:', error);
        res.status(500).json({ error: 'Failed to fix storage URLs', details: error instanceof Error ? error.message : String(error) });
    }
});
// ---- Migration endpoint: copy root collections into tenant subcollections ----
app.post('/api/superadmin/migration/subcollections/run', verifyAuth, verifySuperAdmin, async (req, res) => {
    try {
        const db = admin.firestore();
        const { dryRun = false, collections, complexes } = req.body || {};
        const targetCollections = Array.isArray(collections) && collections.length
            ? collections
            : ['packages', 'parking_entries', 'reservations', 'zones', 'news', 'outbox'];
        // Resolve complexes to process
        let complexIds = [];
        if (Array.isArray(complexes) && complexes.length) {
            complexIds = complexes;
        }
        else {
            const all = await db.collection('complexes').select().get();
            complexIds = all.docs.map(d => d.id);
        }
        const writer = db.bulkWriter();
        const summary = {};
        targetCollections.forEach(c => summary[c] = { scanned: 0, migrated: 0 });
        for (const cid of complexIds) {
            for (const col of targetCollections) {
                const rootSnap = await db.collection(col).where('complexId', '==', cid).get();
                summary[col].scanned += rootSnap.size;
                for (const docSnap of rootSnap.docs) {
                    const data = docSnap.data();
                    const destRef = db.collection('complexes').doc(cid).collection(col).doc(docSnap.id);
                    if (!dryRun) {
                        writer.set(destRef, Object.assign(Object.assign({}, data), { migratedAt: admin.firestore.FieldValue.serverTimestamp() }), { merge: true });
                    }
                    summary[col].migrated += 1;
                }
            }
        }
        await writer.close();
        return res.json({
            status: 'ok',
            dryRun,
            processedComplexes: complexIds.length,
            collections: targetCollections,
            summary,
        });
    }
    catch (error) {
        console.error('Error running subcollection migration:', error);
        return res.status(500).json({ error: 'Failed to run migration', details: error instanceof Error ? error.message : String(error) });
    }
});
// Alternative migration endpoint protected by a server-side secret stored in Firestore.
// Allows non-technical admins to run migration without generating an ID token.
app.post('/api/superadmin/migration/subcollections/run-keyed', async (req, res) => {
    try {
        const db = admin.firestore();
        const providedKey = (req.headers['x-admin-key'] || req.headers['x-admin-secret']);
        if (!providedKey) {
            return res.status(401).json({ error: 'Missing x-admin-key header' });
        }
        const secretDoc = await db.collection('adminSecrets').doc('migration').get();
        if (!secretDoc.exists) {
            return res.status(400).json({ error: "Missing secret: create doc 'adminSecrets/migration' with field 'key'" });
        }
        const secretData = secretDoc.data();
        const storedKey = secretData.key || secretData.KEY || secretData.secret || secretData.SECRET || '';
        if (!storedKey || storedKey !== providedKey) {
            return res.status(403).json({ error: 'Invalid admin key' });
        }
        const { dryRun = false, collections, complexes } = req.body || {};
        const targetCollections = Array.isArray(collections) && collections.length
            ? collections
            : ['packages', 'parking_entries', 'reservations', 'zones', 'news', 'outbox'];
        let complexIds = [];
        if (Array.isArray(complexes) && complexes.length) {
            complexIds = complexes;
        }
        else {
            const all = await db.collection('complexes').select().get();
            complexIds = all.docs.map(d => d.id);
        }
        const writer = db.bulkWriter();
        const summary = {};
        targetCollections.forEach(c => summary[c] = { scanned: 0, migrated: 0 });
        for (const cid of complexIds) {
            for (const col of targetCollections) {
                const rootSnap = await db.collection(col).where('complexId', '==', cid).get();
                summary[col].scanned += rootSnap.size;
                for (const docSnap of rootSnap.docs) {
                    const data = docSnap.data();
                    const destRef = db.collection('complexes').doc(cid).collection(col).doc(docSnap.id);
                    if (!dryRun) {
                        writer.set(destRef, Object.assign(Object.assign({}, data), { migratedAt: admin.firestore.FieldValue.serverTimestamp() }), { merge: true });
                    }
                    summary[col].migrated += 1;
                }
            }
        }
        await writer.close();
        return res.json({ status: 'ok', dryRun, processedComplexes: complexIds.length, collections: targetCollections, summary });
    }
    catch (error) {
        console.error('Error running keyed subcollection migration:', error);
        return res.status(500).json({ error: 'Failed to run migration', details: error instanceof Error ? error.message : String(error) });
    }
});
// Endpoint temporal de inicialización removido tras completar la migración.
// Secure cleanup endpoint: removes fake/test data and stale outbox entries
app.post('/api/superadmin/cleanup/firestore/run-keyed', async (req, res) => {
    try {
        const db = admin.firestore();
        const auth = admin.auth();
        const providedKey = (req.headers['x-admin-key'] || req.headers['X-Admin-Key'] || '');
        if (!providedKey) {
            return res.status(401).json({ error: 'Missing admin key' });
        }
        const secretDoc = await db.collection('adminSecrets').doc('migration').get();
        if (!secretDoc.exists) {
            return res.status(403).json({ error: 'Admin secret not configured' });
        }
        const secretData = secretDoc.data();
        const storedKey = secretData.key || secretData.KEY || secretData.secret || secretData.SECRET || '';
        if (!storedKey || storedKey !== providedKey) {
            return res.status(403).json({ error: 'Invalid admin key' });
        }
        const { dryRun = true, complexes, collections = ['users', 'packages', 'parking_entries', 'reservations', 'zones', 'news', 'outbox'], olderThanDays = 180, mode = 'delete', // 'delete' | 'archive'
        removeRootMigrated = false, } = req.body || {};
        const cutoff = Date.now() - olderThanDays * 24 * 60 * 60 * 1000;
        const isTestString = (s) => {
            if (!s)
                return false;
            const v = s.toLowerCase();
            return v.includes('test') || v.includes('fake') || v.startsWith('zzz') || v.includes('[test]') || v.includes('prueba');
        };
        const markArchive = async (docRef) => {
            if (dryRun)
                return;
            await docRef.update({ archivedAt: admin.firestore.FieldValue.serverTimestamp() });
        };
        const performDelete = async (docRef, writer) => {
            if (dryRun)
                return;
            writer.delete(docRef);
        };
        const summary = {};
        const ensureSum = (k) => {
            if (!summary[k])
                summary[k] = { scanned: 0, deleted: 0, archived: 0 };
        };
        // Resolve complexes to operate on
        let complexIds = [];
        if (Array.isArray(complexes) && complexes.length) {
            complexIds = complexes;
        }
        else {
            const complexesSnap = await db.collection('complexes').select().get();
            complexIds = complexesSnap.docs.map((d) => d.id);
        }
        const writer = db.bulkWriter();
        // Helper to process a query with a predicate
        const processQuery = async (key, q, predicate) => {
            ensureSum(key);
            const snap = await q.get();
            for (const doc of snap.docs) {
                summary[key].scanned += 1;
                const data = doc.data();
                if (!predicate(data))
                    continue;
                if (mode === 'archive') {
                    await markArchive(doc.ref);
                    summary[key].archived += 1;
                }
                else {
                    await performDelete(doc.ref, writer);
                    summary[key].deleted += 1;
                }
            }
        };
        // Users cleanup (Firestore + Auth)
        if (collections.includes('users')) {
            ensureSum('usersRoot');
            const usersSnap = await db.collection('users').select().get();
            for (const doc of usersSnap.docs) {
                summary['usersRoot'].scanned += 1;
                const data = doc.data();
                const docId = doc.id;
                const email = ((data === null || data === void 0 ? void 0 : data.email) || '').toLowerCase();
                const isSynthetic = !!(data === null || data === void 0 ? void 0 : data.synthetic) || docId.startsWith('fake-');
                const isFakeEmail = isTestString(email) || email.endsWith('.test') || email.includes('example.test');
                if (!(isSynthetic || isFakeEmail))
                    continue;
                // Delete Firestore doc
                if (mode === 'archive') {
                    await markArchive(doc.ref);
                    summary['usersRoot'].archived += 1;
                }
                else {
                    await performDelete(doc.ref, writer);
                    summary['usersRoot'].deleted += 1;
                }
                // Delete Auth user if present
                const uid = data === null || data === void 0 ? void 0 : data.uid;
                if (!dryRun && uid) {
                    try {
                        await auth.deleteUser(uid);
                    }
                    catch (e) {
                        console.warn(`Auth delete failed for uid=${uid}:`, e instanceof Error ? e.message : String(e));
                    }
                }
            }
        }
        // Root collections cleanup (safe: fake/test only)
        if (collections.includes('packages')) {
            await processQuery('packagesRoot', db.collection('packages'), (d) => !!(d === null || d === void 0 ? void 0 : d.isFake) || isTestString(d === null || d === void 0 ? void 0 : d.trackingCode) || isTestString(d === null || d === void 0 ? void 0 : d.recipientEmail));
            if (removeRootMigrated) {
                for (const cid of complexIds) {
                    await processQuery('packagesRootMigrated', db.collection('packages').where('complexId', '==', cid), () => true);
                }
            }
        }
        if (collections.includes('parking_entries')) {
            await processQuery('parking_entriesRoot', db.collection('parking_entries'), (d) => !!(d === null || d === void 0 ? void 0 : d.isFake) || isTestString(d === null || d === void 0 ? void 0 : d.plate) || isTestString(d === null || d === void 0 ? void 0 : d.residentEmail));
            if (removeRootMigrated) {
                for (const cid of complexIds) {
                    await processQuery('parking_entriesRootMigrated', db.collection('parking_entries').where('complexId', '==', cid), () => true);
                }
            }
        }
        if (collections.includes('reservations')) {
            await processQuery('reservationsRoot', db.collection('reservations'), (d) => !!(d === null || d === void 0 ? void 0 : d.isFake) || isTestString(d === null || d === void 0 ? void 0 : d.title) || isTestString(d === null || d === void 0 ? void 0 : d.residentEmail));
            if (removeRootMigrated) {
                for (const cid of complexIds) {
                    await processQuery('reservationsRootMigrated', db.collection('reservations').where('complexId', '==', cid), () => true);
                }
            }
        }
        if (collections.includes('zones')) {
            await processQuery('zonesRoot', db.collection('zones'), (d) => isTestString(d === null || d === void 0 ? void 0 : d.name));
            if (removeRootMigrated) {
                for (const cid of complexIds) {
                    await processQuery('zonesRootMigrated', db.collection('zones').where('complexId', '==', cid), () => true);
                }
            }
        }
        if (collections.includes('news')) {
            await processQuery('newsRoot', db.collection('news'), (d) => isTestString(d === null || d === void 0 ? void 0 : d.title) || isTestString(d === null || d === void 0 ? void 0 : d.authorEmail));
            if (removeRootMigrated) {
                for (const cid of complexIds) {
                    await processQuery('newsRootMigrated', db.collection('news').where('complexId', '==', cid), () => true);
                }
            }
        }
        if (collections.includes('outbox')) {
            await processQuery('outboxRoot', db.collection('outbox'), (d) => {
                var _a, _b, _c, _d, _e, _f;
                const ts = ((_f = (_c = (_b = (_a = d === null || d === void 0 ? void 0 : d.updatedAt) === null || _a === void 0 ? void 0 : _a.toMillis) === null || _b === void 0 ? void 0 : _b.call(_a)) !== null && _c !== void 0 ? _c : (_e = (_d = d === null || d === void 0 ? void 0 : d.createdAt) === null || _d === void 0 ? void 0 : _d.toMillis) === null || _e === void 0 ? void 0 : _e.call(_d)) !== null && _f !== void 0 ? _f : 0);
                const isOld = ts > 0 && ts < cutoff;
                const status = ((d === null || d === void 0 ? void 0 : d.status) || '').toLowerCase();
                const isFinal = status === 'sent' || status === 'failed';
                return isTestString(d === null || d === void 0 ? void 0 : d.subject) || isTestString(d === null || d === void 0 ? void 0 : d.to) || (isFinal && isOld);
            });
            if (removeRootMigrated) {
                for (const cid of complexIds) {
                    await processQuery('outboxRootMigrated', db.collection('outbox').where('complexId', '==', cid), () => true);
                }
            }
        }
        // Subcollections under complexes
        for (const cid of complexIds) {
            const base = db.collection('complexes').doc(cid);
            if (collections.includes('packages')) {
                await processQuery('packages', base.collection('packages'), (d) => !!(d === null || d === void 0 ? void 0 : d.isFake) || isTestString(d === null || d === void 0 ? void 0 : d.trackingCode) || isTestString(d === null || d === void 0 ? void 0 : d.recipientEmail));
            }
            if (collections.includes('parking_entries')) {
                await processQuery('parking_entries', base.collection('parking_entries'), (d) => !!(d === null || d === void 0 ? void 0 : d.isFake) || isTestString(d === null || d === void 0 ? void 0 : d.plate) || isTestString(d === null || d === void 0 ? void 0 : d.residentEmail));
            }
            if (collections.includes('reservations')) {
                await processQuery('reservations', base.collection('reservations'), (d) => !!(d === null || d === void 0 ? void 0 : d.isFake) || isTestString(d === null || d === void 0 ? void 0 : d.title) || isTestString(d === null || d === void 0 ? void 0 : d.residentEmail));
            }
            if (collections.includes('zones')) {
                await processQuery('zones', base.collection('zones'), (d) => isTestString(d === null || d === void 0 ? void 0 : d.name));
            }
            if (collections.includes('news')) {
                await processQuery('news', base.collection('news'), (d) => isTestString(d === null || d === void 0 ? void 0 : d.title) || isTestString(d === null || d === void 0 ? void 0 : d.authorEmail));
            }
            if (collections.includes('outbox')) {
                await processQuery('outbox', base.collection('outbox'), (d) => {
                    var _a, _b, _c, _d, _e, _f;
                    const ts = ((_f = (_c = (_b = (_a = d === null || d === void 0 ? void 0 : d.updatedAt) === null || _a === void 0 ? void 0 : _a.toMillis) === null || _b === void 0 ? void 0 : _b.call(_a)) !== null && _c !== void 0 ? _c : (_e = (_d = d === null || d === void 0 ? void 0 : d.createdAt) === null || _d === void 0 ? void 0 : _d.toMillis) === null || _e === void 0 ? void 0 : _e.call(_d)) !== null && _f !== void 0 ? _f : 0);
                    const isOld = ts > 0 && ts < cutoff;
                    const status = ((d === null || d === void 0 ? void 0 : d.status) || '').toLowerCase();
                    const isFinal = status === 'sent' || status === 'failed';
                    return isTestString(d === null || d === void 0 ? void 0 : d.subject) || isTestString(d === null || d === void 0 ? void 0 : d.to) || (isFinal && isOld);
                });
            }
        }
        await writer.close();
        return res.json({ status: 'ok', dryRun, processedComplexes: complexIds.length, mode, olderThanDays, collections, summary });
    }
    catch (error) {
        console.error('Error running cleanup:', error);
        return res.status(500).json({ error: 'Failed to run cleanup', details: error instanceof Error ? error.message : String(error) });
    }
});
//# sourceMappingURL=index.js.map