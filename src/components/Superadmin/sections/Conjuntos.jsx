import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, Chip, Avatar
} from '@mui/material';
import { Add, Edit, Delete, Apartment } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import dayjs from 'dayjs';

export default function Conjuntos() {
  const [complexes, setComplexes] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ name: '', slug: '', contactEmail: '', address: '', primaryColor: '#4A90E2' });

  useEffect(() => {
    return onSnapshot(collection(db, 'complexes'), (snap) => setComplexes(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, []);

  const handleOpen = (item = null) => {
    if (item) {
      setEditItem(item);
      setForm({ name: item.name || '', slug: item.slug || '', contactEmail: item.contactEmail || '', address: item.address || '', primaryColor: item.primaryColor || '#4A90E2' });
    } else {
      setEditItem(null);
      setForm({ name: '', slug: '', contactEmail: '', address: '', primaryColor: '#4A90E2' });
    }
    setOpenDialog(true);
  };

  const handleSave = async () => {
    if (!form.name) return;
    if (editItem) {
      await updateDoc(doc(db, 'complexes', editItem.id), { ...form, updatedAt: serverTimestamp() });
    } else {
      await addDoc(collection(db, 'complexes'), { ...form, createdAt: serverTimestamp() });
    }
    setOpenDialog(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este conjunto?')) return;
    await deleteDoc(doc(db, 'complexes', id));
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Conjuntos</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => handleOpen()}>Nuevo Conjunto</Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow><TableCell>Conjunto</TableCell><TableCell>Slug</TableCell><TableCell>Email</TableCell><TableCell>Dirección</TableCell><TableCell>Acciones</TableCell></TableRow>
          </TableHead>
          <TableBody>
            {complexes.length === 0 ? (
              <TableRow><TableCell colSpan={5} align="center">Sin conjuntos registrados</TableCell></TableRow>
            ) : complexes.map((c) => (
              <TableRow key={c.id} hover>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Avatar sx={{ bgcolor: c.primaryColor || 'primary.main', width: 32, height: 32, fontSize: 14 }}>{(c.name || '?')[0]}</Avatar>
                    <strong>{c.name}</strong>
                  </Box>
                </TableCell>
                <TableCell><Chip label={c.slug || '-'} size="small" /></TableCell>
                <TableCell>{c.contactEmail || '-'}</TableCell>
                <TableCell>{c.address || '-'}</TableCell>
                <TableCell>
                  <IconButton size="small" onClick={() => handleOpen(c)}><Edit fontSize="small" /></IconButton>
                  <IconButton size="small" onClick={() => handleDelete(c.id)}><Delete fontSize="small" /></IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editItem ? 'Editar Conjunto' : 'Nuevo Conjunto'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}><TextField fullWidth label="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="mi-conjunto" /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Color principal" type="color" value={form.primaryColor} onChange={(e) => setForm({ ...form, primaryColor: e.target.value })} InputLabelProps={{ shrink: true }} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Email contacto" type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Dirección" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleSave}>{editItem ? 'Guardar' : 'Crear'}</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
