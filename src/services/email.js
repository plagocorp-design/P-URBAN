import { collection, addDoc, serverTimestamp, getDocs, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';

// Cola de emails en Firestore (outbox). Un Cloud Function/worker debería consumirla.
function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const isArray = Array.isArray(obj);
  const out = isArray ? [] : {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue;
    if (value && typeof value === 'object') {
      const nested = sanitizeObject(value);
      // Always keep nested objects/arrays even if they become empty
      out[key] = nested;
    } else {
      out[key] = value;
    }
  }
  return out;
}

export async function queueEmail({ to, subject, html, type, complexId, meta = {}, attachments = [] }) {
  if (!to || !subject) return;
  try {
    const safeMeta = sanitizeObject({ ...meta, attachments });
    await addDoc(collection(db, 'outbox'), {
      to,
      subject,
      html,
      type,
      complexId,
      status: 'queued',
      createdAt: serverTimestamp(),
      meta: safeMeta,
    });
  } catch (err) {
    console.error('Error en queueEmail:', err);
  }
}

export async function notifyNewsToComplex(complexId, subject, html) {
  try {
    const q = query(collection(db, 'users'), where('complexId', '==', complexId));
    const snap = await getDocs(q);
    const baseUrl = (typeof window !== 'undefined' && window.location?.origin) ? window.location.origin : 'https://app.p-urban.com';
    const tasks = snap.docs.map((d) => {
      const u = d.data();
      // Generate secure unsubscribe token
      const token = btoa(`${d.id}-news-unsubscribe`);
      const unsubscribeUrl = `${baseUrl}/unsubscribe?userId=${d.id}&token=${token}&type=news`;
      return queueEmail({
        to: u.email,
        subject,
        html,
        type: 'news_notification',
        complexId,
        meta: { userId: d.id, unsubscribeUrl },
      });
    });
    await Promise.all(tasks);
  } catch (err) {
    console.error('Error notificando noticias:', err);
  }
}

function brandHeaderHtml(brand = {}) {
  const name = brand.name || 'P-Urban';
  const color = brand.primaryColor || '#4A90E2';
  const logoUrl = brand.logoUrl;
  return `
    <div style="background:${color};color:#fff;padding:20px;border-radius:8px 8px 0 0;text-align:center;">
      ${logoUrl ? `<img src="${logoUrl}" alt="${name}" style="max-height:60px;margin-bottom:10px;"/>` : ''}
      <h1 style="margin:0;font-family: 'League Spartan', Arial, sans-serif;">${name}</h1>
    </div>
  `;
}

export function reservationEmailHtml({ zoneName, date, startTime, endTime, status, brand, reason, attendanceCode, validationUrl }) {
  const titleMap = {
    cancelled: 'Cancelación de Reserva',
    declined: 'Reserva Declinada',
    approved: 'Reserva Aprobada',
    confirmed: 'Confirmación de Reserva',
  };
  const title = titleMap[status] || 'Actualización de Reserva';
  const extraMessage = (() => {
    if (status === 'approved') {
      return '<p>Tu reservación ha sido revisada y autorizada.</p>';
    }
    if (status === 'declined' && reason) {
      return `<p><strong>Motivo:</strong> ${reason}</p>`;
    }
    if (status === 'cancelled' && reason) {
      return `<p><strong>Motivo:</strong> ${reason}</p>`;
    }
    return '';
  })();
  const qrUrl = validationUrl ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(validationUrl)}` : '';
  return `
    <div style="font-family: 'League Spartan', Arial, sans-serif;max-width:600px;margin:0 auto;">
      ${brandHeaderHtml(brand)}
      <div style="background:#fff;padding:24px;border:1px solid #ddd;border-radius:0 0 8px 8px;">
        <h2 style="margin-top:0;">${title}</h2>
        <p>Zona: <strong>${zoneName}</strong></p>
        <p>Fecha: <strong>${date}</strong></p>
        <p>Horario: <strong>${startTime} - ${endTime}</strong></p>
        <p>Estado: <strong>${status}</strong></p>
        ${extraMessage}
        ${attendanceCode ? `<hr style="margin:16px 0;border:none;border-top:1px solid #eee;" />
        <p><strong>Código de asistencia:</strong> ${attendanceCode}</p>` : ''}
        ${validationUrl ? `<p>Validación (solo Admin/Instructor): <a href="${validationUrl}" style="color:#4A90E2;">Abrir enlace seguro</a></p>` : ''}
        ${qrUrl ? `<div style="text-align:center;margin-top:12px;">
          <img src="${qrUrl}" alt="QR de validación" style="width:200px;height:200px;border:1px solid #ddd;border-radius:8px;" />
          <p style="font-size:12px;color:#555;margin-top:8px;">El enlace solo funciona si accedes con perfil de administrador o instructor.</p>
        </div>` : ''}
      </div>
    </div>
  `;
}

// Alias específico para cancelación
export function cancelEmailHtml(params) {
  return reservationEmailHtml({ ...params, status: 'cancelled' });
}

// Notificación de noticias
export function newsEmailHtml({ title, description, imageUrl, link, brand, unsubscribeUrl }) {
  return `
    <div style="font-family: 'League Spartan', Arial, sans-serif;max-width:600px;margin:0 auto;">
      ${brandHeaderHtml(brand)}
      <div style="background:#fff;padding:24px;border:1px solid #ddd;border-radius:0 0 8px 8px;">
        <h2 style="margin-top:0;">${title}</h2>
        ${imageUrl ? `<img src="${imageUrl}" alt="${title}" style="max-width:100%;height:auto;border-radius:8px;margin:12px 0;"/>` : ''}
        <p>${description}</p>
        ${link ? `<p><a href="${link}" target="_blank" style="color:#4A90E2;">Ver más</a></p>` : ''}
        ${unsubscribeUrl ? `<p style="margin-top:20px;font-size:12px;color:#666;">Si no deseas recibir noticias, <a href="${unsubscribeUrl}" style="color:#4A90E2;">darte de baja</a>.</p>` : ''}
      </div>
    </div>
  `;
}

// Envío de credenciales de usuario
export function userCredentialsEmailHtml({ name, email, tempPassword, brand, loginUrl }) {
  const safeLoginUrl = loginUrl || (typeof window !== 'undefined' ? `${window.location.origin}/login` : 'https://app.p-urban.com/login');
  return `
    <div style="font-family: 'League Spartan', Arial, sans-serif;max-width:600px;margin:0 auto;">
      ${brandHeaderHtml(brand)}
      <div style="background:#fff;padding:24px;border:1px solid #ddd;border-radius:0 0 8px 8px;">
        <h2 style="margin-top:0;">Bienvenido(a)</h2>
        <p>Hola ${name || ''}, tu acceso ha sido creado.</p>
        <p>Email: <strong>${email}</strong></p>
        <p>Contraseña temporal: <strong>${tempPassword}</strong></p>
        <p>Por seguridad, al ingresar se te pedirá cambiarla.</p>
        <p>Accede aquí: <a href="${safeLoginUrl}" style="color:#4A90E2;">Ingresar</a></p>
      </div>
    </div>
  `;
}

// Backwards compatibility export (por si hay importaciones existentes)
export const credentialsEmailHtml = userCredentialsEmailHtml;
