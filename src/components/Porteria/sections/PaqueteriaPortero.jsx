import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, Alert, CircularProgress
} from '@mui/material';
import { Add, CheckCircle, Search } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function PaqueteriaPortero() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [packages, setPackages] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ tower: '', apartment: '', receiverName: '', carrier: '', trackingCode: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'packages'), where('complexId', '==', activeComplexId), orderBy('receivedAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setPackages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const handleCreate = async () => {
    if (!form.tower || !form.apartment || !form.receiverName) return;
    setError('');
    try {
      await addDoc(collection(db, 'packages'), {
        complexId: activeComplexId, ...form, status: 'Pending Pickup',
        receivedAt: serverTimestamp(), receivedBy: currentUser.uid, createdAt: serverTimestamp()
      });
      setForm({ tower: '', apartment: '', receiverName: '', carrier: '', trackingCode: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al registrar paquete: ' + err.message);
    }
  };

  const handleDeliver = async (id) => {
    setError('');
    try {
      await updateDoc(doc(db, 'packages', id), { status: 'Delivered', deliveredAt: serverTimestamp(), deliveredBy: currentUser.uid });
    } catch (err) {
      setError('Error al marcar como entregado: ' + err.message);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Paquetería</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>Registrar Paquete</Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow><TableCell>Torre/Apto</TableCell><TableCell>Destinatario</TableCell><TableCell>Transportadora</TableCell><TableCell>Estado</TableCell><TableCell>Fecha</TableCell><TableCell>Acciones</TableCell></TableRow>
          </TableHead>
          <TableBody>
            {packages.length === 0 ? (
              <TableRow><TableCell colSpan={6} align="center">Sin paquetes</TableCell></TableRow>
            ) : packages.map((pkg) => (
              <TableRow key={pkg.id} hover>
                <TableCell><strong>{pkg.tower}-{pkg.apartment}</strong></TableCell>
                <TableCell>{pkg.receiverName}</TableCell>
                <TableCell>{pkg.carrier || '-'}</TableCell>
                <TableCell><Chip label={pkg.status} color={pkg.status === 'Pending Pickup' ? 'warning' : pkg.status === 'Delivered' ? 'success' : 'default'} size="small" /></TableCell>
                <TableCell>{pkg.receivedAt ? dayjs(pkg.receivedAt.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell>
                <TableCell>
                  {pkg.status === 'Pending Pickup' && <IconButton color="success" size="small" onClick={() => handleDeliver(pkg.id)}><CheckCircle /></IconButton>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Registrar Paquete</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}><TextField fullWidth label="Torre" value={form.tower} onChange={(e) => setForm({ ...form, tower: e.target.value })} required /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Apartamento" value={form.apartment} onChange={(e) => setForm({ ...form, apartment: e.target.value })} required /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Destinatario" value={form.receiverName} onChange={(e) => setForm({ ...form, receiverName: e.target.value })} required /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Transportadora" value={form.carrier} onChange={(e) => setForm({ ...form, carrier: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Tracking" value={form.trackingCode} onChange={(e) => setForm({ ...form, trackingCode: e.target.value })} /></Grid>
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
