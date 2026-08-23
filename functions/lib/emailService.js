"use strict";
var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q;
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailTemplates = exports.sendEmail = void 0;
const nodemailer = require("nodemailer");
const googleapis_1 = require("googleapis");
const functions = require("firebase-functions");
const admin = require("firebase-admin");
// Gmail/API/SMTP configuration (prefer Firebase Functions config, fallback to env)
const runtimeConfig = (typeof functions.config === 'function') ? functions.config() : {};
const CLIENT_ID = ((_a = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.gmail) === null || _a === void 0 ? void 0 : _a.client_id) || process.env.GMAIL_CLIENT_ID;
const CLIENT_SECRET = ((_b = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.gmail) === null || _b === void 0 ? void 0 : _b.client_secret) || process.env.GMAIL_CLIENT_SECRET;
const REFRESH_TOKEN = ((_c = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.gmail) === null || _c === void 0 ? void 0 : _c.refresh_token) || process.env.GMAIL_REFRESH_TOKEN;
const FROM_EMAIL = ((_d = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.email) === null || _d === void 0 ? void 0 : _d.from) || process.env.FROM_EMAIL || 'noreply@p-urban.com';
const FROM_NAME = ((_e = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.email) === null || _e === void 0 ? void 0 : _e.from_name) || process.env.FROM_NAME || 'P-Urban';
const REPLY_TO = ((_f = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.email) === null || _f === void 0 ? void 0 : _f.reply_to) || process.env.REPLY_TO || FROM_EMAIL;
const SMTP_USER = ((_g = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.smtp) === null || _g === void 0 ? void 0 : _g.user) || process.env.SMTP_USER;
const SMTP_PASS = ((_h = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.smtp) === null || _h === void 0 ? void 0 : _h.pass) || process.env.SMTP_PASS;
const SMTP_HOST = ((_j = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.smtp) === null || _j === void 0 ? void 0 : _j.host) || process.env.SMTP_HOST || 'smtp.gmail.com';
const SMTP_PORT = Number(((_k = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.smtp) === null || _k === void 0 ? void 0 : _k.port) || process.env.SMTP_PORT || 587);
const SMTP_SECURE = ((_m = (((_l = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.smtp) === null || _l === void 0 ? void 0 : _l.secure) || process.env.SMTP_SECURE)) !== null && _m !== void 0 ? _m : 'false').toString() === 'true';
const DKIM_DOMAIN = ((_o = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.dkim) === null || _o === void 0 ? void 0 : _o.domain) || process.env.DKIM_DOMAIN;
const DKIM_SELECTOR = ((_p = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.dkim) === null || _p === void 0 ? void 0 : _p.selector) || process.env.DKIM_SELECTOR;
const DKIM_PRIVATE_KEY = ((_q = runtimeConfig === null || runtimeConfig === void 0 ? void 0 : runtimeConfig.dkim) === null || _q === void 0 ? void 0 : _q.private_key) || process.env.DKIM_PRIVATE_KEY;
/**
 * Creates a Gmail transporter using OAuth2
 */
async function createGmailTransporter() {
    const oauth2Client = new googleapis_1.google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, 'https://developers.google.com/oauthplayground');
    oauth2Client.setCredentials({
        refresh_token: REFRESH_TOKEN,
    });
    // Nodemailer puede gestionar el flujo XOAUTH2 usando refreshToken
    return nodemailer.createTransport({
        service: 'gmail',
        auth: {
            type: 'OAuth2',
            user: FROM_EMAIL,
            clientId: CLIENT_ID,
            clientSecret: CLIENT_SECRET,
            refreshToken: REFRESH_TOKEN,
        },
    });
}
/**
 * Fallback SMTP transporter (if Gmail API fails)
 */
function createSMTPTransporter() {
    const transportOptions = {
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_SECURE,
        auth: SMTP_USER && SMTP_PASS ? {
            user: SMTP_USER,
            pass: SMTP_PASS,
        } : undefined,
    };
    if (DKIM_DOMAIN && DKIM_SELECTOR && DKIM_PRIVATE_KEY) {
        transportOptions.dkim = {
            domainName: DKIM_DOMAIN,
            keySelector: DKIM_SELECTOR,
            privateKey: DKIM_PRIVATE_KEY,
        };
    }
    return nodemailer.createTransport(transportOptions);
}
/**
 * Sends an email using Gmail API or SMTP fallback
 */
async function sendEmail(emailData) {
    var _a, _b, _c, _d, _e, _f;
    let transporter;
    // Prefer SMTP if explicit credentials are provided
    if (SMTP_USER && SMTP_PASS) {
        transporter = createSMTPTransporter();
    }
    else {
        try {
            // Try Gmail API first
            transporter = await createGmailTransporter();
        }
        catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            console.warn('Gmail API failed, falling back to SMTP:', msg);
            transporter = createSMTPTransporter();
        }
    }
    try {
        const kind = (((_b = (_a = transporter === null || transporter === void 0 ? void 0 : transporter.options) === null || _a === void 0 ? void 0 : _a.auth) === null || _b === void 0 ? void 0 : _b.type) === 'OAuth2') ? 'OAuth2' : 'SMTP';
        console.log(`Email transporter selected: ${kind}, from: ${FROM_EMAIL}`);
    }
    catch (_) {
        // noop
    }
    const fromName = ((_d = (_c = emailData === null || emailData === void 0 ? void 0 : emailData.meta) === null || _c === void 0 ? void 0 : _c.brand) === null || _d === void 0 ? void 0 : _d.name) || FROM_NAME;
    const headers = {};
    if ((_e = emailData === null || emailData === void 0 ? void 0 : emailData.meta) === null || _e === void 0 ? void 0 : _e.unsubscribeUrl) {
        headers['List-Unsubscribe'] = `<${emailData.meta.unsubscribeUrl}>`;
    }
    if ((emailData === null || emailData === void 0 ? void 0 : emailData.type) === 'news_notification') {
        headers['Precedence'] = 'bulk';
    }
    // Build attachments from Firebase Storage if provided
    let attachments = undefined;
    if (((_f = emailData === null || emailData === void 0 ? void 0 : emailData.meta) === null || _f === void 0 ? void 0 : _f.attachments) && emailData.meta.attachments.length > 0) {
        const bucket = admin.storage().bucket();
        const built = await Promise.all(emailData.meta.attachments.map(async (att) => {
            try {
                const [buffer] = await bucket.file(att.storagePath).download();
                return {
                    filename: att.filename || att.storagePath.split('/').pop() || 'adjunto',
                    content: buffer,
                    contentType: att.contentType,
                };
            }
            catch (err) {
                console.warn('Attachment download failed:', att.storagePath, err);
                return null;
            }
        }));
        attachments = built.filter(Boolean);
    }
    const mailOptions = {
        from: `${fromName} <${FROM_EMAIL}>`,
        to: emailData.to,
        subject: emailData.subject,
        html: emailData.html,
        replyTo: REPLY_TO,
        headers,
        attachments,
    };
    try {
        const result = await transporter.sendMail(mailOptions);
        console.log('Email sent successfully:', result.messageId);
    }
    catch (error) {
        console.error('Failed to send email:', error);
        throw error;
    }
}
exports.sendEmail = sendEmail;
/**
 * Email templates for different types of notifications
 */
exports.emailTemplates = {
    userCredentials: (data) => `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Bienvenido a P-Urban</title>
      <style>
        body { font-family: 'League Spartan', Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #4A90E2; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: white; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 8px 8px; }
        .button { display: inline-block; background: #28A745; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
        .credentials { background: #f8f9fa; padding: 15px; border-radius: 6px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>¡Bienvenido a P-Urban!</h1>
          <p>Tu cuenta ha sido creada exitosamente</p>
        </div>
        <div class="content">
          <p>Hola,</p>
          <p>Tu cuenta para el conjunto <strong>${data.complexName}</strong> ha sido creada. Aquí están tus credenciales de acceso:</p>
          
          <div class="credentials">
            <p><strong>Email:</strong> ${data.email}</p>
            <p><strong>Contraseña temporal:</strong> ${data.tempPassword}</p>
          </div>
          
          <p><strong>Importante:</strong> Por seguridad, deberás cambiar tu contraseña en el primer inicio de sesión.</p>
          
          <a href="${data.loginUrl}" class="button">Iniciar Sesión</a>
          
          <p>Si tienes alguna pregunta, contacta al administrador de tu conjunto.</p>
          
          <p>Saludos,<br>Equipo P-Urban</p>
        </div>
      </div>
    </body>
    </html>
  `,
    reservationConfirm: (data) => `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Reserva Confirmada</title>
      <style>
        body { font-family: 'League Spartan', Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #28A745; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: white; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 8px 8px; }
        .reservation-details { background: #e8f5e8; padding: 15px; border-radius: 6px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✅ Reserva Confirmada</h1>
        </div>
        <div class="content">
          <p>¡Tu reserva ha sido confirmada exitosamente!</p>
          
          <div class="reservation-details">
            <h3>Detalles de tu reserva:</h3>
            <p><strong>Zona:</strong> ${data.zoneName}</p>
            <p><strong>Fecha:</strong> ${new Date(data.date).toLocaleDateString('es-ES')}</p>
            <p><strong>Hora:</strong> ${data.startTime} - ${data.endTime}</p>
            <p><strong>Conjunto:</strong> ${data.complexName}</p>
          </div>
          
          <p>Recuerda llegar puntualmente y seguir las normas de la zona.</p>
          
          <p>Saludos,<br>Equipo P-Urban</p>
        </div>
      </div>
    </body>
    </html>
  `,
    reservationCancel: (data) => `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Reserva Cancelada</title>
      <style>
        body { font-family: 'League Spartan', Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #DC3545; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: white; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 8px 8px; }
        .reservation-details { background: #f8d7da; padding: 15px; border-radius: 6px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>❌ Reserva Cancelada</h1>
        </div>
        <div class="content">
          <p>Tu reserva ha sido cancelada.</p>
          
          <div class="reservation-details">
            <h3>Detalles de la reserva cancelada:</h3>
            <p><strong>Zona:</strong> ${data.zoneName}</p>
            <p><strong>Fecha:</strong> ${new Date(data.date).toLocaleDateString('es-ES')}</p>
            <p><strong>Hora:</strong> ${data.startTime} - ${data.endTime}</p>
            <p><strong>Conjunto:</strong> ${data.complexName}</p>
          </div>
          
          <p>Puedes hacer una nueva reserva cuando lo desees.</p>
          
          <p>Saludos,<br>Equipo P-Urban</p>
        </div>
      </div>
    </body>
    </html>
  `,
    newsNotification: (data) => `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Nueva Noticia - ${data.complexName}</title>
      <style>
        body { font-family: 'League Spartan', Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #4A90E2; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .content { background: white; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 8px 8px; }
        .news-image { max-width: 100%; height: auto; border-radius: 6px; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>📢 Nueva Noticia</h1>
          <p>${data.complexName}</p>
        </div>
        <div class="content">
          <h2>${data.title}</h2>
          
          ${data.imageUrl ? `<img src="${data.imageUrl}" alt="Imagen de la noticia" class="news-image">` : ''}
          
          <div>${data.content}</div>
          
          <p>Saludos,<br>Administración ${data.complexName}</p>
        </div>
      </div>
    </body>
    </html>
  `
};
//# sourceMappingURL=emailService.js.map