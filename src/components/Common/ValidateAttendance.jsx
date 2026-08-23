import React, { useState } from 'react';
import { Box, Typography, Card, CardContent, TextField, Button, Alert, CircularProgress } from '@mui/material';
import { QrCode } from '@mui/icons-material';
import { db } from '../../config/firebase';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';

export default function ValidateAttendance() {
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleValidate = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const q = query(collection(db, 'reservations'), where('validationCode', '==', code.trim()));
      const snap = await getDocs(q);
      if (snap.empty) {
        setResult({ success: false, message: 'Código no válido o reserva no encontrada' });
      } else {
        const reservationDoc = snap.docs[0];
        const data = reservationDoc.data();
        if (data.status === 'confirmed') {
          await updateDoc(doc(db, 'reservations', reservationDoc.id), {
            status: 'attended',
            attendedAt: new Date().toISOString()
          });
          setResult({ success: true, message: `Asistencia registrada: ${data.zoneId || 'Zona'} - ${data.date || ''} ${data.startTime || ''}` });
        } else if (data.status === 'attended') {
          setResult({ success: false, message: 'Esta reserva ya fue validada anteriormente' });
        } else {
          setResult({ success: false, message: `Reserva en estado: ${data.status}` });
        }
      }
    } catch (err) {
      setResult({ success: false, message: 'Error al validar: ' + err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'background.default', p: 2 }}>
      <Card sx={{ maxWidth: 400, width: '100%', p: 2 }}>
        <CardContent>
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <QrCode sx={{ fontSize: 48, color: 'primary.main' }} />
            <Typography variant="h5" fontWeight={700} sx={{ mt: 1 }}>Validar Asistencia</Typography>
            <Typography variant="body2" color="text.secondary">Ingresa el código de tu reserva</Typography>
          </Box>

          {result && <Alert severity={result.success ? 'success' : 'error'} sx={{ mb: 2 }}>{result.message}</Alert>}

          <TextField fullWidth label="Código de validación" value={code} onChange={(e) => setCode(e.target.value)}
            sx={{ mb: 2 }} placeholder="Ej: ABC123" />
          <Button fullWidth variant="contained" onClick={handleValidate} disabled={loading || !code.trim()}>
            {loading ? <CircularProgress size={24} /> : 'Validar'}
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
}
