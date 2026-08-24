import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Dialog, DialogTitle,
  DialogContent, DialogActions, Avatar, IconButton, Chip, MenuItem, Alert, CircularProgress
} from '@mui/material';
import { Add, Pets, Delete, Edit } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const SPECIES = ['Perro', 'Gato', 'Ave', 'Reptil', 'Pez', 'Otro'];

export default function Mascotas() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [pets, setPets] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ name: '', species: '', breed: '', tower: '', apartment: '', notes: '', imageUrl: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'pets'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setPets(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const handleCreate = async () => {
    if (!form.name || !form.species) return;
    setError('');
    try {
      await addDoc(collection(db, 'pets'), {
        complexId: activeComplexId, ...form,
        ownerId: currentUser.uid, ownerName: (userProfile?.name || userProfile?.displayName || ''),
        createdAt: serverTimestamp()
      });
      setForm({ name: '', species: '', breed: '', tower: '', apartment: '', notes: '', imageUrl: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al registrar mascota: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Estás seguro de eliminar esta mascota?')) return;
    setError('');
    try {
      await deleteDoc(doc(db, 'pets', id));
    } catch (err) {
      setError('Error al eliminar mascota: ' + err.message);
    }
  };

  const speciesEmoji = { 'Perro': '🐕', 'Gato': '🐈', 'Ave': '🦜', 'Reptil': '🦎', 'Pez': '🐟', 'Otro': '🐾' };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Mascotas</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>
          Registrar Mascota
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={2}>
        {pets.length === 0 ? (
          <Grid item xs={12}><Card><CardContent><Typography color="text.secondary" align="center">Sin mascotas registradas</Typography></CardContent></Card></Grid>
        ) : pets.map((pet) => (
          <Grid item xs={12} sm={6} md={4} key={pet.id}>
            <Card>
              {pet.imageUrl && (
                <Box sx={{ height: 140, backgroundImage: `url(${pet.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center', bgcolor: 'grey.200' }} />
              )}
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                  <Avatar sx={{ width: 56, height: 56, fontSize: 28, bgcolor: 'primary.light' }}>
                    {speciesEmoji[pet.species] || '🐾'}
                  </Avatar>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="h6" fontWeight={700}>{pet.name}</Typography>
                    <Typography variant="body2" color="text.secondary">{pet.breed || pet.species}</Typography>
                  </Box>
                  {(pet.ownerId === currentUser?.uid || userProfile?.role === 'admin') && (
                    <IconButton size="small" onClick={() => handleDelete(pet.id)}><Delete fontSize="small" /></IconButton>
                  )}
                </Box>
                <Chip label={pet.species} size="small" sx={{ mb: 1 }} />
                {pet.tower && pet.apartment && (
                  <Typography variant="body2" color="text.secondary">Torre {pet.tower} · Apto {pet.apartment}</Typography>
                )}
                <Typography variant="caption" color="text.secondary" display="block">
                  Dueño: {pet.ownerName}
                </Typography>
                {pet.notes && <Typography variant="body2" sx={{ mt: 1 }}>{pet.notes}</Typography>}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Registrar Mascota</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}><TextField fullWidth label="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Especie" value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })} required>
                {SPECIES.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6}><TextField fullWidth label="Raza" value={form.breed} onChange={(e) => setForm({ ...form, breed: e.target.value })} /></Grid>
            <Grid item xs={3}><TextField fullWidth label="Torre" value={form.tower} onChange={(e) => setForm({ ...form, tower: e.target.value })} /></Grid>
            <Grid item xs={3}><TextField fullWidth label="Apto" value={form.apartment} onChange={(e) => setForm({ ...form, apartment: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Notas" multiline rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="URL de foto (opcional)" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate}>Registrar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
