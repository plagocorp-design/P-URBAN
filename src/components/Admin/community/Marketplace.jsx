import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Dialog, DialogTitle,
  DialogContent, DialogActions, Chip, Avatar, IconButton, MenuItem, Alert, CircularProgress
} from '@mui/material';
import { Add, Store, Search, Phone, Delete } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const CATEGORIES = ['Electrónica', 'Hogar', 'Ropa', 'Servicios', 'Alimentos', 'Deportes', 'Otros'];

export default function Marketplace() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', price: '', category: '', contact: '', imageUrl: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'marketplace_items'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const filtered = items.filter(item => {
    if (categoryFilter && item.category !== categoryFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return (item.title || '').toLowerCase().includes(s) || (item.description || '').toLowerCase().includes(s);
    }
    return true;
  });

  const handleCreate = async () => {
    if (!form.title || !form.price) return;
    setError('');
    try {
      await addDoc(collection(db, 'marketplace_items'), {
        complexId: activeComplexId, ...form, price: parseFloat(form.price),
        sellerId: currentUser.uid, sellerName: (userProfile?.name || userProfile?.displayName || ''),
        createdAt: serverTimestamp()
      });
      setForm({ title: '', description: '', price: '', category: '', contact: '', imageUrl: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al publicar artículo: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Estás seguro de eliminar este artículo?')) return;
    setError('');
    try {
      await deleteDoc(doc(db, 'marketplace_items', id));
    } catch (err) {
      setError('Error al eliminar artículo: ' + err.message);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Marketplace</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>
          Publicar Artículo
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={8}>
          <TextField fullWidth size="small" placeholder="Buscar artículos..." value={search} onChange={(e) => setSearch(e.target.value)}
            InputProps={{ startAdornment: <Search sx={{ mr: 1 }} /> }} />
        </Grid>
        <Grid item xs={12} md={4}>
          <TextField fullWidth select size="small" label="Categoría" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <MenuItem value="">Todas</MenuItem>
            {CATEGORIES.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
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
          <Grid item xs={12}><Card><CardContent><Typography color="text.secondary" align="center">Sin artículos publicados</Typography></CardContent></Card></Grid>
        ) : filtered.map((item) => (
          <Grid item xs={12} sm={6} md={4} key={item.id}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              {item.imageUrl && <Box sx={{ height: 160, backgroundImage: `url(${item.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />}
              <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Typography variant="h6" fontWeight={700}>{item.title}</Typography>
                  {(item.sellerId === currentUser?.uid || userProfile?.role === 'admin') && (
                    <IconButton size="small" onClick={() => handleDelete(item.id)}><Delete fontSize="small" /></IconButton>
                  )}
                </Box>
                <Chip label={item.category} size="small" sx={{ alignSelf: 'flex-start', mb: 1 }} />
                <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>{item.description}</Typography>
                <Typography variant="h5" fontWeight={700} color="primary" sx={{ mt: 1 }}>${(item.price || 0).toLocaleString()}</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
                  <Avatar sx={{ width: 24, height: 24, fontSize: 10, bgcolor: 'secondary.main' }}>{(item.sellerName || '?')[0]}</Avatar>
                  <Typography variant="caption">{item.sellerName}</Typography>
                </Box>
                {item.contact && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                    <Phone fontSize="small" color="action" />
                    <Typography variant="caption">{item.contact}</Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Publicar Artículo</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}><TextField fullWidth label="Título" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Descripción" multiline rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Precio" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required InputProps={{ startAdornment: '$' }} /></Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Categoría" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}><TextField fullWidth label="Contacto (teléfono)" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="URL de imagen (opcional)" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate}>Publicar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
