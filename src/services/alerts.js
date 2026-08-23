import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { queueEmail } from './email';

// Notifica a los administradores del conjunto cuando Portería no puede cargar paquetes
// por problemas de permisos o índices.
export async function notifyAdminOnPackagesLoadError({ complexId, error, originUrl }) {
  if (!complexId) return;
  try {
    const qAdmins = query(
      collection(db, 'users'),
      where('complexId', '==', complexId),
      where('role', '==', 'admin')
    );
    const snap = await getDocs(qAdmins);
    const adminEmails = snap.docs.map((d) => d.data()?.email).filter(Boolean);
    if (adminEmails.length === 0) return;

    const subject = 'Alerta: Portería no puede cargar paquetes';
    const msg = typeof error === 'string' ? error : (error?.message || 'Error desconocido');
    const link = originUrl || 'https://p-urban.web.app/admin/porteria';
    const html = [
      '<div style="font-family: \'League Spartan\', Arial, sans-serif;max-width:600px;margin:0 auto;">',
      '<h2 style="margin-top:0;">Problema detectado en Portería</h2>',
      `<p>Se detectó un error al cargar la lista de paquetes para el conjunto <strong>${complexId}</strong>.</p>`,
      `<p><strong>Motivo:</strong> ${msg}</p>`,
      '<p>Acción sugerida:</p>',
      '<ul>',
      '<li>Verificar reglas de Firestore para la colección <code>packages</code>.</li>',
      '<li>Desplegar índices compuestos requeridos (por <code>complexId</code> y <code>receivedAt</code>).</li>',
      '</ul>',
      `<p>Acceso rápido a Portería: <a href="${link}" target="_blank" style="color:#4A90E2;">Abrir Portería</a></p>`,
      '</div>'
    ].join('');

    const tasks = adminEmails.map((to) => queueEmail({
      to,
      subject,
      html,
      type: 'alert_packages_load_error',
      complexId,
      meta: { complexId, originUrl: link, error: msg }
    }));
    await Promise.allSettled(tasks);
  } catch (e) {
    console.error('No se pudo notificar a administración sobre error de paquetes:', e);
  }
}

