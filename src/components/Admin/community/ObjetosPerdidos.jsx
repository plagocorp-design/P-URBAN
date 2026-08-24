import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Dialog, DialogTitle,
  DialogContent, DialogActions, Chip, Avatar, IconButton, MenuItem, Alert, CircularProgress
} from '@mui/material';
import { Add, HelpOutline, Search, CheckCircle, Delete } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const TYPES = ['Perdido', 'Encontrado'];
const CATEGORIES = ['Llave', 'Documento', 'Electrónico', 'Ropa', 'Mascota', 'Bolsa', 'Otro'];

export default function ObjetosPerdidos() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ title: '', type: 'Perdido', category: '', description: '', location: '', contact: '', imageUrl: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'lost_found'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const filtered = items.filter(item => {
    if (typeFilter && item.type !== typeFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return (item.title || '').toLowerCase().includes(s) || (item.description || '').toLowerCase().includes(s);
    }
    return true;
  });

  const handleCreate = async () => {
    if (!form.title) return;
    setError('');
    try {
      await addDoc(collection(db, 'lost_found'), {
        complexId: activeComplexId, ...form, status: 'active',
        reporterId: currentUser.uid, reporterName: (userProfile?.name || userProfile?.displayName || ''),
        createdAt: serverTimestamp()
      });
      setForm({ title: '', type: 'Perdido', category: '', description: '', location: '', contact: '', imageUrl: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al reportar objeto: ' + err.message);
    }
  };

  const handleResolve = async (id) => {
    setError('');
    try {
      await updateDoc(doc(db, 'lost_found', id), { status: 'resolved', resolvedAt: serverTimestamp() });
    } catch (err) {
      setError('Error al resolver objeto: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Estás seguro de eliminar este objeto?')) return;
    setError('');
    try {
      await deleteDoc(doc(db, 'lost_found', id));
    } catch (err) {
      setError('Error al eliminar objeto: ' + err.message);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Objetos Perdidos</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>
          Reportar Objeto
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={8}>
          <TextField fullWidth size="small" placeholder="Buscar objetos..." value={search} onChange={(e) => setSearch(e.target.value)}
            InputProps={{ startAdornment: <Search sx={{ mr: 1 }} /> }} />
        </Grid>
        <Grid item xs={12} md={4}>
          <TextField fullWidth select size="small" label="Filtrar por tipo" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <MenuItem value="">Todos</MenuItem>
            <MenuItem value="Perdido">Perdidos</MenuItem>
            <MenuItem value="Encontrado">Encontrados</MenuItem>
          </TextField>
        </Grid>
      </Grid>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={2}>
        {filtered.length === 0 ? (
          <Grid item xs={12}><Card><CardContent><Typography color="text.secondary" align="center">Sin objetos reportados</Typography></CardContent></Card></Grid>
        ) : filtered.map((item) => (
          <Grid item xs={12} sm={6} md={4} key={item.id}>
            <Card sx={{ height: '100%' }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <Avatar sx={{ bgcolor: item.type === 'Perdido' ? 'error.main' : 'success.main', width: 40, height: 40 }}>
                      <HelpOutline />
                    </Avatar>
                    <Box>
                      <Typography variant="h6" fontWeight={700}>{item.title}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {item.createdAt ? dayjs(item.createdAt.toDate()).format('DD/MM/YY HH:mm') : ''}
                      </Typography>
                    </Box>
                  </Box>
                  <Box>
                    {(item.reporterId === currentUser?.uid || userProfile?.role === 'admin') && (
                      <IconButton size="small" onClick={() => handleDelete(item.id)}><Delete fontSize="small" /></IconButton>
                    )}
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', gap: 0.5, my: 1 }}>
                  <Chip label={item.type} size="small" color={item.type === 'Perdido' ? 'error' : 'success'} />
                  {item.category && <Chip label={item.category} size="small" variant="outlined" />}
                  <Chip label={item.status === 'resolved' ? 'Resuelto' : 'Activo'} size="small"
                    color={item.status === 'resolved' ? 'success' : 'warning'} />
                </Box>

                {item.description && <Typography variant="body2" color="text.secondary">{item.description}</Typography>}
                {item.location && <Typography variant="caption" display="block">📍 {item.location}</Typography>}
                {item.contact && <Typography variant="caption" display="block">📞 {item.contact}</Typography>}

                {item.status === 'active' && (
                  <Button size="small" startIcon={<CheckCircle />} onClick={() => handleResolve(item.id)} sx={{ mt: 1 }}>
                    Marcar como resuelto
                  </Button>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Reportar Objeto</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}><TextField fullWidth label="Título" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required placeholder="Ej: Llaves encontradas en lobby" /></Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Categoría" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}><TextField fullWidth label="Descripción" multiline rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Ubicación" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Contacto" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="URL de imagen (opcional)" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} /></Grid>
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
