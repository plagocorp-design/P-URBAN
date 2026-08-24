import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, MenuItem, Alert, InputAdornment, Tabs, Tab, Avatar, CircularProgress
} from '@mui/material';
import {
  Add, Search, CheckCircle, AssignmentReturn, Archive, PhotoCamera, FilterList
} from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const STATUS_COLORS = {
  'Unidentified': 'warning', 'Pending Pickup': 'info', 'Awaiting Confirmation': 'primary',
  'Delivered': 'success', 'Closed': 'success', 'Returned': 'error', 'Archived - Sent to Admin': 'default'
};

export default function Paqueteria() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [packages, setPackages] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ tower: '', apartment: '', receiverName: '', carrier: '', trackingCode: '', notes: '' });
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

  const filtered = packages.filter(p => {
    if (filter !== 'all' && p.status !== filter) return false;
    if (search) {
      const s = search.toLowerCase();
      return (p.tower || '').toLowerCase().includes(s) || (p.apartment || '').toLowerCase().includes(s) ||
        (p.receiverName || '').toLowerCase().includes(s) || (p.trackingCode || '').toLowerCase().includes(s);
    }
    return true;
  });

  const handleCreate = async () => {
    if (!form.tower || !form.apartment || !form.receiverName) return;
    setError('');
    try {
      await addDoc(collection(db, 'packages'), {
        complexId: activeComplexId, ...form, status: 'Pending Pickup',
        receivedAt: serverTimestamp(), receivedBy: currentUser.uid, createdAt: serverTimestamp()
      });
      setForm({ tower: '', apartment: '', receiverName: '', carrier: '', trackingCode: '', notes: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al guardar: ' + err.message);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    setError('');
    try {
      await updateDoc(doc(db, 'packages', id), {
        status: newStatus, [newStatus === 'Delivered' ? 'deliveredAt' : 'returnedAt']: serverTimestamp(),
        [newStatus === 'Delivered' ? 'deliveredBy' : 'returnedBy']: currentUser.uid
      });
    } catch (err) {
      setError('Error al actualizar estado: ' + err.message);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Paquetería</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => { setError(''); setOpenDialog(true); }}>
          Nuevo Paquete
        </Button>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth size="small" placeholder="Buscar por torre, apartamento, nombre..."
                value={search} onChange={(e) => setSearch(e.target.value)}
                InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Tabs value={filter} onChange={(e, v) => setFilter(v)} variant="scrollable" scrollButtons="auto">
                <Tab label="Todos" value="all" />
                <Tab label="Pendientes" value="Pending Pickup" />
                <Tab label="Sin identificar" value="Unidentified" />
                <Tab label="Entregados" value="Delivered" />
                <Tab label="Devueltos" value="Returned" />
              </Tabs>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Torre/Apto</TableCell>
              <TableCell>Destinatario</TableCell>
              <TableCell>Transportadora</TableCell>
              <TableCell>Tracking</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} align="center">Sin paquetes registrados</TableCell></TableRow>
            ) : filtered.map((pkg) => (
              <TableRow key={pkg.id} hover>
                <TableCell><strong>{pkg.tower}-{pkg.apartment}</strong></TableCell>
                <TableCell>{pkg.receiverName}</TableCell>
                <TableCell>{pkg.carrier || '-'}</TableCell>
                <TableCell><Typography variant="body2" color="text.secondary">{pkg.trackingCode || '-'}</Typography></TableCell>
                <TableCell><Chip label={pkg.status} color={STATUS_COLORS[pkg.status] || 'default'} size="small" /></TableCell>
                <TableCell>{pkg.receivedAt ? dayjs(pkg.receivedAt.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell>
                <TableCell>
                  {pkg.status === 'Pending Pickup' && (
                    <IconButton color="success" size="small" onClick={() => handleStatusChange(pkg.id, 'Delivered')} title="Entregar">
                      <CheckCircle />
                    </IconButton>
                  )}
                  {pkg.status === 'Delivered' && (
                    <IconButton color="warning" size="small" onClick={() => handleStatusChange(pkg.id, 'Returned')} title="Devolver">
                      <AssignmentReturn />
                    </IconButton>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Registrar Nuevo Paquete</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}><TextField fullWidth label="Torre" value={form.tower} onChange={(e) => setForm({ ...form, tower: e.target.value })} required /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Apartamento" value={form.apartment} onChange={(e) => setForm({ ...form, apartment: e.target.value })} required /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Nombre del destinatario" value={form.receiverName} onChange={(e) => setForm({ ...form, receiverName: e.target.value })} required /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Transportadora" value={form.carrier} onChange={(e) => setForm({ ...form, carrier: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Código de rastreo" value={form.trackingCode} onChange={(e) => setForm({ ...form, trackingCode: e.target.value })} /></Grid>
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
