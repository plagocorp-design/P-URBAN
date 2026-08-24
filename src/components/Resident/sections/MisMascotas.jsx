import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, Avatar, IconButton, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, MenuItem, Alert
} from '@mui/material';
import { Pets, Delete, Add } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, deleteDoc, doc, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';

const SPECIES = ['Perro', 'Gato', 'Ave', 'Reptil', 'Pez', 'Otro'];
const speciesEmoji = { 'Perro': '🐕', 'Gato': '🐈', 'Ave': '🦜', 'Reptil': '🦎', 'Pez': '🐟', 'Otro': '🐾' };

export default function MisMascotas() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [pets, setPets] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ name: '', species: '', breed: '', notes: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeComplexId || !currentUser) return;
    const q = query(collection(db, 'pets'), where('complexId', '==', activeComplexId), where('ownerId', '==', currentUser.uid));
    return onSnapshot(q, (snap) => setPets(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [activeComplexId, currentUser]);

  const handleCreate = async () => {
    if (!form.name || !form.species) return;
    setError('');
    try {
      await addDoc(collection(db, 'pets'), {
        complexId: activeComplexId, ...form,
        tower: userProfile?.tower || '', apartment: userProfile?.apartment || '',
        ownerId: currentUser.uid, ownerName: (userProfile?.name || userProfile?.displayName || ''),
        createdAt: serverTimestamp()
      });
      setForm({ name: '', species: '', breed: '', notes: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al registrar mascota: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar esta mascota?')) return;
    setError('');
    try {
      await deleteDoc(doc(db, 'pets', id));
    } catch (err) {
      setError('Error al eliminar mascota: ' + err.message);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Mis Mascotas</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>Agregar Mascota</Button>
      </Box>
      <Grid container spacing={2}>
        {pets.length === 0 ? (
          <Grid item xs={12}><Card><CardContent><Typography color="text.secondary" align="center">No tienes mascotas registradas</Typography></CardContent></Card></Grid>
        ) : pets.map((pet) => (
          <Grid item xs={12} sm={6} md={4} key={pet.id}>
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Avatar sx={{ width: 56, height: 56, fontSize: 28, bgcolor: 'primary.light' }}>{speciesEmoji[pet.species] || '🐾'}</Avatar>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="h6" fontWeight={700}>{pet.name}</Typography>
                    <Typography variant="body2" color="text.secondary">{pet.breed || pet.species}</Typography>
                  </Box>
                  <IconButton size="small" onClick={() => handleDelete(pet.id)}><Delete fontSize="small" /></IconButton>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Agregar Mascota</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}><TextField fullWidth label="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Especie" value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })} required>
                {SPECIES.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}><TextField fullWidth label="Raza" value={form.breed} onChange={(e) => setForm({ ...form, breed: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Notas" multiline rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Grid>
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
