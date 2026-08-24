import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, MenuItem, Alert, CircularProgress
} from '@mui/material';
import { Add, Login as LoginIcon, Logout, Search } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const VEHICLE_TYPES = ['Carro', 'Moto', 'Bicicleta', 'Camioneta', 'Otro'];

export default function Parqueadero() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ plate: '', type: 'Carro', residentName: '', tower: '', apartment: '', notes: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'parking_entries'), where('complexId', '==', activeComplexId), orderBy('entryTime', 'desc'));
    return onSnapshot(q, (snap) => {
      setEntries(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const filtered = entries.filter(e => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (e.plate || '').toLowerCase().includes(s) || (e.residentName || '').toLowerCase().includes(s);
  });

  const activeEntries = filtered.filter(e => e.status === 'active');
  const historyEntries = filtered.filter(e => e.status !== 'active');

  const handleRegisterEntry = async () => {
    if (!form.plate) return;
    setError('');
    try {
      await addDoc(collection(db, 'parking_entries'), {
        complexId: activeComplexId, ...form, status: 'active',
        entryTime: serverTimestamp(), registeredBy: currentUser.uid
      });
      setForm({ plate: '', type: 'Carro', residentName: '', tower: '', apartment: '', notes: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al guardar: ' + err.message);
    }
  };

  const handleExit = async (id) => {
    setError('');
    try {
      await updateDoc(doc(db, 'parking_entries', id), {
        status: 'exited', exitTime: serverTimestamp(), exitedBy: currentUser.uid
      });
    } catch (err) {
      setError('Error al registrar salida: ' + err.message);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Acceso y Parqueadero</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => { setError(''); setOpenDialog(true); }}>
          Registrar Entrada
        </Button>
      </Box>

      <TextField
        fullWidth size="small" placeholder="Buscar por placa o nombre..."
        value={search} onChange={(e) => setSearch(e.target.value)}
        InputProps={{ startAdornment: <Search sx={{ mr: 1 }} /> }}
        sx={{ mb: 3 }}
      />

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Vehículos Activos ({activeEntries.length})</Typography>
          <TableContainer component={Paper} sx={{ mb: 4 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Placa</TableCell>
              <TableCell>Tipo</TableCell>
              <TableCell>Residente</TableCell>
              <TableCell>Torres/Apto</TableCell>
              <TableCell>Hora Entrada</TableCell>
              <TableCell>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {activeEntries.length === 0 ? (
              <TableRow><TableCell colSpan={6} align="center">Sin vehículos activos</TableCell></TableRow>
            ) : activeEntries.map((entry) => (
              <TableRow key={entry.id} hover>
                <TableCell><strong>{entry.plate}</strong></TableCell>
                <TableCell><Chip label={entry.type} size="small" /></TableCell>
                <TableCell>{entry.residentName || '-'}</TableCell>
                <TableCell>{entry.tower && entry.apartment ? `${entry.tower}-${entry.apartment}` : '-'}</TableCell>
                <TableCell>{entry.entryTime ? dayjs(entry.entryTime.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell>
                <TableCell>
                  <IconButton color="error" size="small" onClick={() => handleExit(entry.id)} title="Registrar salida">
                    <Logout />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Historial</Typography>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Placa</TableCell>
              <TableCell>Tipo</TableCell>
              <TableCell>Residente</TableCell>
              <TableCell>Entrada</TableCell>
              <TableCell>Salida</TableCell>
              <TableCell>Estado</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {historyEntries.slice(0, 20).map((entry) => (
              <TableRow key={entry.id} hover>
                <TableCell>{entry.plate}</TableCell>
                <TableCell>{entry.type}</TableCell>
                <TableCell>{entry.residentName || '-'}</TableCell>
                <TableCell>{entry.entryTime ? dayjs(entry.entryTime.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell>
                <TableCell>{entry.exitTime ? dayjs(entry.exitTime.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell>
                <TableCell><Chip label={entry.status === 'active' ? 'Activo' : 'Salido'} color={entry.status === 'active' ? 'success' : 'default'} size="small" /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
        </>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Registrar Entrada de Vehículo</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}><TextField fullWidth label="Placa" value={form.plate} onChange={(e) => setForm({ ...form, plate: e.target.value.toUpperCase() })} required /></Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {VEHICLE_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}><TextField fullWidth label="Nombre del residente" value={form.residentName} onChange={(e) => setForm({ ...form, residentName: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Torre" value={form.tower} onChange={(e) => setForm({ ...form, tower: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Apartamento" value={form.apartment} onChange={(e) => setForm({ ...form, apartment: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Notas" multiline rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleRegisterEntry}>Registrar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
