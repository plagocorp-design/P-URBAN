import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip,
  Button, TextField, Grid, Dialog, DialogTitle, DialogContent, DialogActions, MenuItem, Alert, CircularProgress
} from '@mui/material';
import { Add } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const TYPES = ['Entrante', 'Saliente'];
const RESULTS = ['Atendida', 'No contestó', 'Ocupado', 'Visitante autorizado', 'Visitante no autorizado'];

export default function CitofoniaPortero() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [calls, setCalls] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ type: 'Entrante', callerName: '', tower: '', apartment: '', result: '', notes: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'citofony_calls'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setCalls(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const handleCreate = async () => {
    setError('');
    try {
      await addDoc(collection(db, 'citofony_calls'), {
        complexId: activeComplexId, ...form, registeredBy: currentUser.uid, operatorName: (userProfile?.name || userProfile?.displayName || ''), createdAt: serverTimestamp()
      });
      setForm({ type: 'Entrante', callerName: '', tower: '', apartment: '', result: '', notes: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al registrar llamada: ' + err.message);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Citofonía</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>Registrar Llamada</Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
        <Table>
          <TableHead><TableRow><TableCell>Tipo</TableCell><TableCell>Llamante</TableCell><TableCell>Torres/Apto</TableCell><TableCell>Resultado</TableCell><TableCell>Fecha</TableCell></TableRow></TableHead>
          <TableBody>
            {calls.length === 0 ? (
              <TableRow><TableCell colSpan={5} align="center">Sin llamadas registradas</TableCell></TableRow>
            ) : calls.map((call) => (
              <TableRow key={call.id} hover>
                <TableCell><Chip label={call.type} color={call.type === 'Entrante' ? 'primary' : 'secondary'} size="small" /></TableCell>
                <TableCell>{call.callerName || '-'}</TableCell>
                <TableCell>{call.tower && call.apartment ? `${call.tower}-${call.apartment}` : '-'}</TableCell>
                <TableCell><Chip label={call.result || '-'} size="small" /></TableCell>
                <TableCell>{call.createdAt ? dayjs(call.createdAt.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Registrar Llamada</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}><TextField fullWidth select label="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}</TextField></Grid>
            <Grid item xs={6}><TextField fullWidth select label="Resultado" value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value })}>{RESULTS.map(r => <MenuItem key={r} value={r}>{r}</MenuItem>)}</TextField></Grid>
            <Grid item xs={12}><TextField fullWidth label="Nombre" value={form.callerName} onChange={(e) => setForm({ ...form, callerName: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Torre" value={form.tower} onChange={(e) => setForm({ ...form, tower: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Apartamento" value={form.apartment} onChange={(e) => setForm({ ...form, apartment: e.target.value })} /></Grid>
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
