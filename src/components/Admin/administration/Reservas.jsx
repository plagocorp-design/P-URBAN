import React, { useState, useEffect, useRef } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, MenuItem, Tabs, Tab, Alert, CircularProgress
} from '@mui/material';
import { Add, EventSeat, Cancel, Search } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function Reservas() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [zones, setZones] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [users, setUsers] = useState({});
  const [tab, setTab] = useState(0);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ zoneId: '', date: '', startTime: '', endTime: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(new Set());

  useEffect(() => {
    if (!activeComplexId) return;
    const unsubZones = onSnapshot(
      query(collection(db, 'zones'), where('complexId', '==', activeComplexId)),
      (snap) => {
        setZones(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        loadedRef.current.add('zones');
        if (loadedRef.current.size >= 3) setLoading(false);
      }
    );
    const unsubRes = onSnapshot(
      query(collection(db, 'reservations'), where('complexId', '==', activeComplexId), orderBy('date', 'desc')),
      (snap) => {
        setReservations(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        loadedRef.current.add('reservations');
        if (loadedRef.current.size >= 3) setLoading(false);
      }
    );
    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), where('complexId', '==', activeComplexId)),
      (snap) => {
        const map = {};
        snap.docs.forEach(d => { map[d.id] = d.data().name || d.data().email || d.id; });
        setUsers(map);
        loadedRef.current.add('users');
        if (loadedRef.current.size >= 3) setLoading(false);
      }
    );
    return () => { unsubZones(); unsubRes(); unsubUsers(); };
  }, [activeComplexId]);

  const activeReservations = reservations.filter(r => r.status === 'confirmed');
  const cancelledReservations = reservations.filter(r => r.status === 'cancelled');

  const handleCreate = async () => {
    if (!form.zoneId || !form.date || !form.startTime) return;
    setError('');
    try {
      await addDoc(collection(db, 'reservations'), {
        complexId: activeComplexId, ...form,
        userId: currentUser.uid, userName: (userProfile?.name || userProfile?.displayName || ''),
        status: 'confirmed', createdAt: serverTimestamp()
      });
      setForm({ zoneId: '', date: '', startTime: '', endTime: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al crear reserva: ' + err.message);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('¿Cancelar esta reserva?')) return;
    setError('');
    try {
      await updateDoc(doc(db, 'reservations', id), { status: 'cancelled', cancelledAt: serverTimestamp() });
    } catch (err) {
      setError('Error al cancelar: ' + err.message);
    }
  };

  const getZoneName = (zoneId) => zones.find(z => z.id === zoneId)?.name || 'Desconocida';

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Reservas</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>
          Nueva Reserva
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700}>{zones.length}</Typography>
            <Typography variant="body2" color="text.secondary">Zonas Disponibles</Typography>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700} color="primary.main">{activeReservations.length}</Typography>
            <Typography variant="body2" color="text.secondary">Reservas Activas</Typography>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700} color="error.main">{cancelledReservations.length}</Typography>
            <Typography variant="body2" color="text.secondary">Canceladas</Typography>
          </CardContent></Card>
        </Grid>
      </Grid>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Tabs value={tab} onChange={(e, v) => setTab(v)}>
            <Tab label={`Activas (${activeReservations.length})`} />
            <Tab label={`Canceladas (${cancelledReservations.length})`} />
            <Tab label={`Zonas (${zones.length})`} />
          </Tabs>
        </CardContent>
      </Card>

      {tab === 0 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Zona</TableCell>
                <TableCell>Residente</TableCell>
                <TableCell>Fecha</TableCell>
                <TableCell>Hora</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell>Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {activeReservations.length === 0 ? (
                <TableRow><TableCell colSpan={6} align="center">Sin reservas activas</TableCell></TableRow>
              ) : activeReservations.map((res) => (
                <TableRow key={res.id} hover>
                  <TableCell><strong>{getZoneName(res.zoneId)}</strong></TableCell>
                  <TableCell>{res.userName || '-'}</TableCell>
                  <TableCell>{res.date || '-'}</TableCell>
                  <TableCell>{res.startTime} - {res.endTime || ''}</TableCell>
                  <TableCell><Chip label="Activa" color="success" size="small" /></TableCell>
                  <TableCell>
                    <IconButton color="error" size="small" onClick={() => handleCancel(res.id)}>
                      <Cancel />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {tab === 1 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow><TableCell>Zona</TableCell><TableCell>Residente</TableCell><TableCell>Fecha</TableCell><TableCell>Estado</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {cancelledReservations.length === 0 ? (
                <TableRow><TableCell colSpan={4} align="center">Sin cancelaciones</TableCell></TableRow>
              ) : cancelledReservations.map((res) => (
                <TableRow key={res.id} hover>
                  <TableCell>{getZoneName(res.zoneId)}</TableCell>
                  <TableCell>{res.userName || '-'}</TableCell>
                  <TableCell>{res.date || '-'}</TableCell>
                  <TableCell><Chip label="Cancelada" color="error" size="small" /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {tab === 2 && (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow><TableCell>Zona</TableCell><TableCell>Capacidad</TableCell><TableCell>Horario</TableCell><TableCell>Instructor</TableCell></TableRow>
            </TableHead>
            <TableBody>
              {zones.map((zone) => (
                <TableRow key={zone.id} hover>
                  <TableCell><strong>{zone.name}</strong></TableCell>
                  <TableCell>{zone.capacity || '-'}</TableCell>
                  <TableCell>{zone.schedule || '-'}</TableCell>
                  <TableCell>{users[zone.instructorId] || 'Sin asignar'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
        </>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Nueva Reserva</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <TextField fullWidth select label="Zona" value={form.zoneId} onChange={(e) => setForm({ ...form, zoneId: e.target.value })} required>
                {zones.map(z => <MenuItem key={z.id} value={z.id}>{z.name}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}><TextField fullWidth label="Fecha" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required InputLabelProps={{ shrink: true }} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Hora inicio" type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} required InputLabelProps={{ shrink: true }} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Hora fin" type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} InputLabelProps={{ shrink: true }} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate}>Reservar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
