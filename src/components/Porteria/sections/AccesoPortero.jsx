import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, IconButton,
  Button, TextField, Grid, Dialog, DialogTitle, DialogContent, DialogActions, MenuItem, Alert, CircularProgress
} from '@mui/material';
import { Add, Logout } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const TYPES = ['Carro', 'Moto', 'Bicicleta', 'Camioneta'];

export default function AccesoPortero() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [entries, setEntries] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ plate: '', type: 'Carro', residentName: '', tower: '', apartment: '' });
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

  const active = entries.filter(e => e.status === 'active');
  const history = entries.filter(e => e.status !== 'active');

  const handleCreate = async () => {
    if (!form.plate) return;
    setError('');
    try {
      await addDoc(collection(db, 'parking_entries'), {
        complexId: activeComplexId, ...form, status: 'active',
        entryTime: serverTimestamp(), registeredBy: currentUser.uid
      });
      setForm({ plate: '', type: 'Carro', residentName: '', tower: '', apartment: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al registrar entrada: ' + err.message);
    }
  };

  const handleExit = async (id) => {
    setError('');
    try {
      await updateDoc(doc(db, 'parking_entries', id), { status: 'exited', exitTime: serverTimestamp(), exitedBy: currentUser.uid });
    } catch (err) {
      setError('Error al registrar salida: ' + err.message);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Acceso y Parqueadero</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>Registrar Entrada</Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Vehículos Activos ({active.length})</Typography>
      <TableContainer component={Paper} sx={{ mb: 4 }}>
        <Table>
          <TableHead><TableRow><TableCell>Placa</TableCell><TableCell>Tipo</TableCell><TableCell>Residente</TableCell><TableCell>Entrada</TableCell><TableCell>Acciones</TableCell></TableRow></TableHead>
          <TableBody>
            {active.length === 0 ? (
              <TableRow><TableCell colSpan={5} align="center">Sin vehículos activos</TableCell></TableRow>
            ) : active.map((entry) => (
              <TableRow key={entry.id} hover>
                <TableCell><strong>{entry.plate}</strong></TableCell>
                <TableCell>{entry.type}</TableCell>
                <TableCell>{entry.residentName || '-'}</TableCell>
                <TableCell>{entry.entryTime ? dayjs(entry.entryTime.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell>
                <TableCell><IconButton color="error" size="small" onClick={() => handleExit(entry.id)}><Logout /></IconButton></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Historial</Typography>
      <TableContainer component={Paper}>
        <Table>
          <TableHead><TableRow><TableCell>Placa</TableCell><TableCell>Tipo</TableCell><TableCell>Entrada</TableCell><TableCell>Salida</TableCell></TableRow></TableHead>
          <TableBody>
            {history.slice(0, 10).map((entry) => (
              <TableRow key={entry.id} hover>
                <TableCell>{entry.plate}</TableCell>
                <TableCell>{entry.type}</TableCell>
                <TableCell>{entry.entryTime ? dayjs(entry.entryTime.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell>
                <TableCell>{entry.exitTime ? dayjs(entry.exitTime.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
        </>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Registrar Entrada</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}><TextField fullWidth label="Placa" value={form.plate} onChange={(e) => setForm({ ...form, plate: e.target.value.toUpperCase() })} required /></Grid>
            <Grid item xs={6}><TextField fullWidth select label="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}</TextField></Grid>
            <Grid item xs={12}><TextField fullWidth label="Residente" value={form.residentName} onChange={(e) => setForm({ ...form, residentName: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Torre" value={form.tower} onChange={(e) => setForm({ ...form, tower: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Apartamento" value={form.apartment} onChange={(e) => setForm({ ...form, apartment: e.target.value })} /></Grid>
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
