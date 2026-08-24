import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, MenuItem, LinearProgress, CircularProgress
} from '@mui/material';
import { Add, Build, CheckCircle, Search, Cancel } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const AREAS = ['Plomería', 'Electricidad', 'Pintura', 'Carpintería', 'Jardinería', 'Limpieza', 'Cerrajería', 'Ascensores', 'General'];
const PRIORITIES = ['Baja', 'Media', 'Alta', 'Urgente'];
const ORDER_STATUS = ['Pendiente', 'En progreso', 'Completada', 'Cancelada'];

export default function Mantenimiento() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [orders, setOrders] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ title: '', area: '', priority: 'Media', description: '', location: '', assignedTo: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'maintenance_orders'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const handleCreate = async () => {
    if (!form.title || !form.area) return;
    await addDoc(collection(db, 'maintenance_orders'), {
      complexId: activeComplexId, ...form, status: 'Pendiente',
      requestedBy: currentUser.uid, requesterName: (userProfile?.name || userProfile?.displayName || ''),
      createdAt: serverTimestamp()
    });
    setForm({ title: '', area: '', priority: 'Media', description: '', location: '', assignedTo: '' });
    setOpenDialog(false);
  };

  const handleStatusChange = async (id, newStatus) => {
    await updateDoc(doc(db, 'maintenance_orders', id), { status: newStatus });
  };

  const priorityColor = { 'Baja': 'info', 'Media': 'warning', 'Alta': 'error', 'Urgente': 'error' };
  const statusColor = { 'Pendiente': 'warning', 'En progreso': 'primary', 'Completada': 'success', 'Cancelada': 'default' };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Mantenimiento</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>
          Nueva Orden
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={3}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700}>{orders.filter(o => o.status === 'Pendiente').length}</Typography>
            <Typography variant="body2" color="text.secondary">Pendientes</Typography>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={3}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700} color="primary.main">{orders.filter(o => o.status === 'En progreso').length}</Typography>
            <Typography variant="body2" color="text.secondary">En Progreso</Typography>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={3}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700} color="success.main">{orders.filter(o => o.status === 'Completada').length}</Typography>
            <Typography variant="body2" color="text.secondary">Completadas</Typography>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={3}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700} color="error.main">{orders.filter(o => o.priority === 'Urgente' && o.status !== 'Completada').length}</Typography>
            <Typography variant="body2" color="text.secondary">Urgentes</Typography>
          </CardContent></Card>
        </Grid>
      </Grid>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Título</TableCell>
              <TableCell>Área</TableCell>
              <TableCell>Prioridad</TableCell>
              <TableCell>Ubicación</TableCell>
              <TableCell>Solicitado por</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow><TableCell colSpan={8} align="center">Sin órdenes de mantenimiento</TableCell></TableRow>
            ) : orders.map((order) => (
              <TableRow key={order.id} hover>
                <TableCell><strong>{order.title}</strong></TableCell>
                <TableCell><Chip label={order.area} size="small" /></TableCell>
                <TableCell><Chip label={order.priority} color={priorityColor[order.priority] || 'default'} size="small" /></TableCell>
                <TableCell>{order.location || '-'}</TableCell>
                <TableCell>{order.requesterName || '-'}</TableCell>
                <TableCell><Chip label={order.status} color={statusColor[order.status] || 'default'} size="small" /></TableCell>
                <TableCell>{order.createdAt ? dayjs(order.createdAt.toDate()).format('DD/MM/YY') : '-'}</TableCell>
                <TableCell>
                  {order.status === 'Pendiente' && (
                    <IconButton color="primary" size="small" onClick={() => handleStatusChange(order.id, 'En progreso')} title="Iniciar">
                      <Build />
                    </IconButton>
                  )}
                  {order.status === 'En progreso' && (
                    <IconButton color="success" size="small" onClick={() => handleStatusChange(order.id, 'Completada')} title="Completar">
                      <CheckCircle />
                    </IconButton>
                  )}
                  {(order.status === 'Pendiente' || order.status === 'En progreso') && (
                    <IconButton color="error" size="small" onClick={() => handleStatusChange(order.id, 'Cancelada')} title="Cancelar">
                      <Cancel />
                    </IconButton>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
        </>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Nueva Orden de Mantenimiento</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}><TextField fullWidth label="Título" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required placeholder="Ej: Fuga de agua en sala" /></Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Área" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} required>
                {AREAS.map(a => <MenuItem key={a} value={a}>{a}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Prioridad" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {PRIORITIES.map(p => <MenuItem key={p} value={p}>{p}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}><TextField fullWidth label="Descripción" multiline rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Ubicación" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Ej: Torre A, Apartamento 301" /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Asignar a (opcional)" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate}>Crear Orden</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
