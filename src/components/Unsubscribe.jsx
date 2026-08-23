import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Alert,
  CircularProgress,
  Container,
} from '@mui/material';
import { CheckCircle, Error, Email } from '@mui/icons-material';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { executeRecaptcha, getRecaptchaSiteKey } from '../utils/recaptcha';

// We load reCAPTCHA Enterprise dynamically (no reliance on raw script src interpolation in index.html)

function Unsubscribe() {
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('processing'); // processing, success, error, invalid
  const [message, setMessage] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [confirming, setConfirming] = useState(false);

  const userId = searchParams.get('userId');
  const token = searchParams.get('token');
  const type = searchParams.get('type') || 'news';

  const handleUnsubscribe = useCallback(async (captchaToken) => {
    if (!userId || !token) {
      setStatus('invalid');
      setMessage('Enlace de cancelación inválido o incompleto.');
      setLoading(false);
      return;
    }

    try {
      // Solicitar cancelación al backend con verificación reCAPTCHA
      const resp = await fetch('/api/public/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, token, type, captchaToken }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok) {
        throw new Error(data?.error || 'Fallo al cancelar');
      }

      if (data?.email) setUserEmail(data.email);

      setStatus('success');
      setMessage(getSuccessMessage(type));
      setLoading(false);

    } catch (error) {
      console.error('Error unsubscribing:', error);
      setStatus('error');
      setMessage('Error al procesar la cancelación. Por favor intenta más tarde.');
      setLoading(false);
    }
  }, [userId, token, type]);

  useEffect(() => {
    // Estado inicial: pedir confirmación (con reCAPTCHA Enterprise al hacer clic)
    setStatus('processing');
  }, []);

  const onConfirmClick = async (e) => {
    e.preventDefault();
    setConfirming(true);

    try {
      if (!window.grecaptcha || !window.grecaptcha.enterprise) {
        setConfirming(false);
        setStatus('error');
        setMessage('No se pudo cargar reCAPTCHA. Intenta recargar la página.');
        return;
      }

      await window.grecaptcha.enterprise.ready(async () => {
        try {
          if (!SITE_KEY) {
            throw new Error('Falta VITE_RECAPTCHA_SITE_KEY en el entorno');
          }
          const token = await window.grecaptcha.enterprise.execute(
            SITE_KEY,
            { action: 'UNSUBSCRIBE' }
          );
          if (!token) {
            throw new Error('No se obtuvo token de reCAPTCHA');
          }
          // Llamar al backend para realizar la cancelación con el token
          setLoading(true);
          await handleUnsubscribe(token);
        } catch (err) {
          console.error('Error ejecutando reCAPTCHA:', err);
          setStatus('error');
          setMessage('Error con reCAPTCHA. Intenta de nuevo.');
        } finally {
          setConfirming(false);
          setLoading(false);
        }
      });
    } catch (err) {
      console.error('Error preparando reCAPTCHA:', err);
      setConfirming(false);
      setStatus('error');
      setMessage('No se pudo inicializar reCAPTCHA.');
    }
  };

  function getSuccessMessage(type) {
    switch (type) {
      case 'news':
        return 'Te has desuscrito exitosamente de las notificaciones de noticias.';
      case 'reservations':
        return 'Te has desuscrito exitosamente de las notificaciones de reservas.';
      default:
        return 'Te has desuscrito exitosamente de todas las notificaciones de email.';
    }
  }

  // Eliminado getTypeLabel no utilizado

  return (
    <Container maxWidth="sm" sx={{ mt: 8, mb: 4 }}>
      <Card>
        <CardContent sx={{ textAlign: 'center', p: 4 }}>
          <Box sx={{ mb: 3 }}>
            <Email sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
            <Typography variant="h4" component="h1" gutterBottom>
              Cancelar Suscripción
            </Typography>
          </Box>

          {loading && (
            <Box sx={{ mb: 3 }}>
              <CircularProgress sx={{ mb: 2 }} />
              <Typography variant="body1">
                Procesando tu solicitud de cancelación...
              </Typography>
            </Box>
          )}

          {!loading && status === 'success' && (
            <Box sx={{ mb: 3 }}>
              <CheckCircle sx={{ fontSize: 48, color: 'success.main', mb: 2 }} />
              <Alert severity="success" sx={{ mb: 2 }}>
                {message}
              </Alert>
              {userEmail && (
                <Typography variant="body2" color="text.secondary">
                  Email: {userEmail}
                </Typography>
              )}
            </Box>
          )}

          {!loading && status === 'error' && (
            <Box sx={{ mb: 3 }}>
              <Error sx={{ fontSize: 48, color: 'error.main', mb: 2 }} />
              <Alert severity="error" sx={{ mb: 2 }}>
                {message}
              </Alert>
            </Box>
          )}

          {!loading && status === 'invalid' && (
            <Box sx={{ mb: 3 }}>
              <Error sx={{ fontSize: 48, color: 'warning.main', mb: 2 }} />
              <Alert severity="warning" sx={{ mb: 2 }}>
                {message}
              </Alert>
              <Typography variant="body2" color="text.secondary">
                Verifica que el enlace esté completo y no haya expirado.
              </Typography>
            </Box>
          )}

          {!loading && status === 'processing' && (
            <Box sx={{ mb: 3 }}>
              <Alert severity="info" sx={{ mb: 2 }}>
                Por seguridad, confirma la cancelación y generaremos un token reCAPTCHA.
              </Alert>
              <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={onConfirmClick}
                  disabled={confirming}
                >
                  {confirming ? 'Confirmando…' : 'Confirmar cancelación'}
                </Button>
              </Box>
            </Box>
          )}

          {!loading && (
            <Box sx={{ mt: 3 }}>
              <Button
                variant="contained"
                href="/"
                sx={{ mr: 2 }}
              >
                Ir al Inicio
              </Button>
              {status === 'success' && (
                <Button
                  variant="outlined"
                  href="/login"
                >
                  Iniciar Sesión
                </Button>
              )}
            </Box>
          )}

          <Box sx={{ mt: 4, pt: 3, borderTop: 1, borderColor: 'divider' }}>
            <Typography variant="body2" color="text.secondary">
              Si tienes preguntas sobre tus preferencias de email,
              contacta al administrador de tu complejo.
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
}

export default Unsubscribe;
