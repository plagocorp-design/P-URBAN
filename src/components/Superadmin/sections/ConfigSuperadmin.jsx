import React, { useState } from 'react';
import { Box, Typography, Card, CardContent, Button, Alert, TextField, Grid } from '@mui/material';
import { Build } from '@mui/icons-material';
import { useAuth } from '../../../contexts/AuthContext';
import { auth } from '../../../config/firebase';

export default function ConfigSuperadmin() {
  const { activeComplexId } = useAuth();
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFixStorageUrls = async () => {
    setLoading(true);
    setMsg('');
    try {
      const token = await auth.currentUser?.getIdToken();
      const apiBase = window.location.hostname === 'localhost' ? 'http://localhost:5001/p-urban/us-central1/api' : '/api';
      const res = await fetch(`${apiBase}/superadmin/tools/fix-storage-urls`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setMsg(data.success ? `URLs reparadas: ${data.fixed || 0}` : 'Error: ' + (data.error || 'Desconocido'));
    } catch (err) {
      setMsg('Error de conexión: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Configuración Global</Typography>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Herramientas de Mantenimiento</Typography>
              {msg && <Alert severity={msg.includes('Error') ? 'error' : 'success'} sx={{ mb: 2 }}>{msg}</Alert>}
              <Button variant="contained" startIcon={<Build />} onClick={handleFixStorageUrls} disabled={loading}>
                {loading ? 'Ejecutando...' : 'Reparar URLs de Storage'}
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Información del Sistema</Typography>
              <Typography variant="body2" color="text.secondary">Firebase Project: p-urban</Typography>
              <Typography variant="body2" color="text.secondary">Conjunto activo: {activeComplexId || 'Ninguno'}</Typography>
              <Typography variant="body2" color="text.secondary">Versión: 1.0.0</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
