import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, TextField, Grid, Button, Avatar,
  Alert, Switch, FormControlLabel, Divider, IconButton
} from '@mui/material';
import { Save, PhotoCamera } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import { useComplex } from '../../../contexts/ComplexContext';

export default function Configuracion() {
  const { activeComplexId } = useAuth();
  const { complexData, refreshComplexData } = useComplex();
  const [form, setForm] = useState({
    name: '', address: '', contactEmail: '', phone: '',
    primaryColor: '#4A90E2', slug: '', logoUrl: '',
    allowCancellations: true, cancellationHours: 24,
    maxReservationsPerUser: 3,
    terms: ''
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (complexData) {
      setForm({
        name: complexData.name || '',
        address: complexData.address || '',
        contactEmail: complexData.contactEmail || '',
        phone: complexData.phone || '',
        primaryColor: complexData.primaryColor || '#4A90E2',
        slug: complexData.slug || '',
        logoUrl: complexData.logoUrl || '',
        allowCancellations: complexData.allowCancellations !== false,
        cancellationHours: complexData.cancellationHours || 24,
        maxReservationsPerUser: complexData.maxReservationsPerUser || 3,
        terms: complexData.terms || ''
      });
    }
  }, [complexData]);

  const handleSave = async () => {
    if (!activeComplexId) return;
    setSaving(true);
    setMsg('');
    try {
      await updateDoc(doc(db, 'complexes', activeComplexId), {
        ...form,
        updatedAt: serverTimestamp()
      });
      await refreshComplexData();
      setMsg('Configuración guardada exitosamente');
    } catch (err) {
      setMsg('Error al guardar: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Configuración del Conjunto</Typography>
        <Button variant="contained" startIcon={<Save />} onClick={handleSave} disabled={saving}>
          {saving ? 'Guardando...' : 'Guardar Cambios'}
        </Button>
      </Box>

      {msg && <Alert severity={msg.includes('Error') ? 'error' : 'success'} sx={{ mb: 3 }}>{msg}</Alert>}

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Información General</Typography>
              <Grid container spacing={2}>
                <Grid item xs={12}><TextField fullWidth label="Nombre del conjunto" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Grid>
                <Grid item xs={12}><TextField fullWidth label="Dirección" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Grid>
                <Grid item xs={6}><TextField fullWidth label="Email de contacto" type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></Grid>
                <Grid item xs={6}><TextField fullWidth label="Teléfono" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Grid>
                <Grid item xs={6}><TextField fullWidth label="Slug (URL)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="mi-conjunto" /></Grid>
                <Grid item xs={6}>
                  <TextField fullWidth label="Color principal" type="color" value={form.primaryColor} onChange={(e) => setForm({ ...form, primaryColor: e.target.value })} InputLabelProps={{ shrink: true }} />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Políticas</Typography>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <FormControlLabel control={<Switch checked={form.allowCancellations} onChange={(e) => setForm({ ...form, allowCancellations: e.target.checked })} />} label="Permitir cancelaciones de reservas" />
                </Grid>
                <Grid item xs={6}>
                  <TextField fullWidth label="Horas mínimas para cancelar" type="number" value={form.cancellationHours} onChange={(e) => setForm({ ...form, cancellationHours: parseInt(e.target.value) || 0 })} />
                </Grid>
                <Grid item xs={6}>
                  <TextField fullWidth label="Máx. reservas por usuario" type="number" value={form.maxReservationsPerUser} onChange={(e) => setForm({ ...form, maxReservationsPerUser: parseInt(e.target.value) || 1 })} />
                </Grid>
                <Grid item xs={12}>
                  <TextField fullWidth label="Términos y condiciones" multiline rows={4} value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} />
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Logo del Conjunto</Typography>
              <Box sx={{ textAlign: 'center', mb: 2 }}>
                <Avatar src={form.logoUrl} sx={{ width: 120, height: 120, mx: 'auto', bgcolor: 'primary.main', fontSize: 40 }}>
                  {(form.name || 'P')[0]}
                </Avatar>
              </Box>
              <TextField fullWidth label="URL del logo" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} placeholder="https://..." size="small" />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
