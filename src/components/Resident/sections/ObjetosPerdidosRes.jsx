import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, Chip, Avatar, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, MenuItem, IconButton, Alert
} from '@mui/material';
import { HelpOutline, Add } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const TYPES = ['Perdido', 'Encontrado'];

export default function ObjetosPerdidosRes() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [items, setItems] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ title: '', type: 'Perdido', description: '', location: '', contact: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'lost_found'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => setItems(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [activeComplexId]);

  const handleCreate = async () => {
    if (!form.title || !form.type) return;
    setError('');
    try {
      await addDoc(collection(db, 'lost_found'), {
        complexId: activeComplexId, ...form, status: 'active',
        reporterId: currentUser.uid,
        reporterName: (userProfile?.name || userProfile?.displayName || ''),
        createdAt: serverTimestamp()
      });
      setForm({ title: '', type: 'Perdido', description: '', location: '', contact: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al reportar objeto: ' + err.message);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Objetos Perdidos</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>Reportar Objeto</Button>
      </Box>
      <Grid container spacing={2}>
        {items.length === 0 ? (
          <Grid item xs={12}><Card><CardContent><Typography color="text.secondary" align="center">Sin objetos reportados</Typography></CardContent></Card></Grid>
        ) : items.map((item) => (
          <Grid item xs={12} sm={6} md={4} key={item.id}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Avatar sx={{ bgcolor: item.type === 'Perdido' ? 'error.main' : 'success.main', width: 40, height: 40 }}><HelpOutline /></Avatar>
                  <Box>
                    <Typography variant="h6" fontWeight={700}>{item.title}</Typography>
                    <Typography variant="caption" color="text.secondary">{item.createdAt ? dayjs(item.createdAt.toDate()).format('DD/MM/YY HH:mm') : ''}</Typography>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 0.5, mb: 1 }}>
                  <Chip label={item.type} size="small" color={item.type === 'Perdido' ? 'error' : 'success'} />
                  <Chip label={item.status === 'resolved' ? 'Resuelto' : 'Activo'} size="small" color={item.status === 'resolved' ? 'success' : 'warning'} />
                </Box>
                {item.description && <Typography variant="body2" color="text.secondary">{item.description}</Typography>}
                {item.location && <Typography variant="caption" display="block">📍 {item.location}</Typography>}
                {item.contact && <Typography variant="caption" display="block">📞 {item.contact}</Typography>}
                {item.reporterName && <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>Reportado por: {item.reporterName}</Typography>}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Reportar Objeto</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}><TextField fullWidth label="Título" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} required>
                {TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6}><TextField fullWidth label="Ubicación" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Descripción" multiline rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Contacto (teléfono/email)" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate}>Reportar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
