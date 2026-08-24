import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, MenuItem, Avatar, CircularProgress
} from '@mui/material';
import { Add, Devices, Wifi, Warning } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const DEVICE_TYPES = ['Sensor de movimiento', 'Cámara', 'Sensor de puerta', 'Sensor de humo', 'Sensor de agua', 'Termostato', 'Cerradura inteligente', 'Otro'];
const DEVICE_STATUS = ['Online', 'Offline', 'Mantenimiento', 'Alerta'];

export default function IoT() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [devices, setDevices] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ name: '', type: '', location: '', ipAddress: '', notes: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'iot_devices'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setDevices(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const handleCreate = async () => {
    if (!form.name || !form.type) return;
    await addDoc(collection(db, 'iot_devices'), {
      complexId: activeComplexId, ...form, status: 'Online',
      createdBy: currentUser.uid, createdAt: serverTimestamp(), lastSeen: serverTimestamp()
    });
    setForm({ name: '', type: '', location: '', ipAddress: '', notes: '' });
    setOpenDialog(false);
  };

  const handleSetStatus = async (id, newStatus) => {
    await updateDoc(doc(db, 'iot_devices', id), { status: newStatus, lastSeen: serverTimestamp() });
  };

  const statusColor = { 'Online': 'success', 'Offline': 'default', 'Mantenimiento': 'warning', 'Alerta': 'error' };
  const statusIcon = { 'Online': <Wifi />, 'Offline': <WifiOff />, 'Mantenimiento': <Devices />, 'Alerta': <Warning /> };

  const onlineCount = devices.filter(d => d.status === 'Online').length;
  const alertCount = devices.filter(d => d.status === 'Alerta').length;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>IoT</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>
          Agregar Dispositivo
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700}>{devices.length}</Typography>
            <Typography variant="body2" color="text.secondary">Total Dispositivos</Typography>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card><CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Avatar sx={{ bgcolor: 'success.main', width: 48, height: 48 }}><Wifi /></Avatar>
            <Box>
              <Typography variant="h3" fontWeight={700} color="success.main">{onlineCount}</Typography>
              <Typography variant="body2" color="text.secondary">En Línea</Typography>
            </Box>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card><CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Avatar sx={{ bgcolor: alertCount > 0 ? 'error.main' : 'grey.500', width: 48, height: 48 }}><Warning /></Avatar>
            <Box>
              <Typography variant="h3" fontWeight={700} color={alertCount > 0 ? 'error.main' : 'text.secondary'}>{alertCount}</Typography>
              <Typography variant="body2" color="text.secondary">Con Alerta</Typography>
            </Box>
          </CardContent></Card>
        </Grid>
      </Grid>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Dispositivo</TableCell>
              <TableCell>Tipo</TableCell>
              <TableCell>Ubicación</TableCell>
              <TableCell>IP</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Última vez visto</TableCell>
              <TableCell>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {devices.length === 0 ? (
              <TableRow><TableCell colSpan={7} align="center">Sin dispositivos registrados</TableCell></TableRow>
            ) : devices.map((device) => (
              <TableRow key={device.id} hover>
                <TableCell><strong>{device.name}</strong></TableCell>
                <TableCell><Chip label={device.type} size="small" /></TableCell>
                <TableCell>{device.location || '-'}</TableCell>
                <TableCell><Typography variant="body2" color="text.secondary">{device.ipAddress || '-'}</Typography></TableCell>
                <TableCell><Chip icon={statusIcon[device.status]} label={device.status} color={statusColor[device.status] || 'default'} size="small" /></TableCell>
                <TableCell>{device.lastSeen ? dayjs(device.lastSeen.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell>
                <TableCell>
                  <TextField select size="small" value={device.status} onChange={(e) => handleSetStatus(device.id, e.target.value)}
                    sx={{ minWidth: 120 }}>
                    {DEVICE_STATUS.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                  </TextField>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
        </>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Agregar Dispositivo IoT</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}><TextField fullWidth label="Nombre del dispositivo" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} required>
                {DEVICE_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6}><TextField fullWidth label="Dirección IP" value={form.ipAddress} onChange={(e) => setForm({ ...form, ipAddress: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Ubicación" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Notas" multiline rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate}>Agregar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
