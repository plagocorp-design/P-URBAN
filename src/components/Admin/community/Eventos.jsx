import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Dialog, DialogTitle,
  DialogContent, DialogActions, Chip, Avatar, IconButton, Alert, CircularProgress
} from '@mui/material';
import { Add, Event, LocationOn, CalendarToday, Delete } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function Eventos() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [events, setEvents] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', date: '', time: '', location: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'events'), where('complexId', '==', activeComplexId), orderBy('date', 'asc'));
    return onSnapshot(q, (snap) => {
      setEvents(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const handleCreate = async () => {
    if (!form.title || !form.date) return;
    setError('');
    try {
      await addDoc(collection(db, 'events'), {
        complexId: activeComplexId, ...form,
        createdBy: currentUser.uid, creatorName: (userProfile?.name || userProfile?.displayName || ''),
        attendees: [], createdAt: serverTimestamp()
      });
      setForm({ title: '', description: '', date: '', time: '', location: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al crear evento: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Estás seguro de eliminar este evento?')) return;
    setError('');
    try {
      await deleteDoc(doc(db, 'events', id));
    } catch (err) {
      setError('Error al eliminar evento: ' + err.message);
    }
  };

  const upcoming = events.filter(e => dayjs(e.date).isAfter(dayjs().subtract(1, 'day').endOf('day')));
  const past = events.filter(e => dayjs(e.date).isBefore(dayjs().startOf('day')));

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Eventos</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>
          Nuevo Evento
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Próximos Eventos</Typography>
      {upcoming.length === 0 ? (
        <Card sx={{ mb: 3 }}><CardContent><Typography color="text.secondary" align="center">Sin eventos próximos</Typography></CardContent></Card>
      ) : (
        <Grid container spacing={2} sx={{ mb: 4 }}>
          {upcoming.map((event) => (
            <Grid item xs={12} sm={6} md={4} key={event.id}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1 }}>
                      <Avatar sx={{ bgcolor: 'primary.main', width: 40, height: 40 }}><Event /></Avatar>
                      <Box>
                        <Typography variant="subtitle2" color="primary">{dayjs(event.date).format('DD MMM')}</Typography>
                        <Typography variant="caption" color="text.secondary">{event.time || ''}</Typography>
                      </Box>
                    </Box>
                    {userProfile?.role === 'admin' && (
                      <IconButton size="small" onClick={() => handleDelete(event.id)}><Delete fontSize="small" /></IconButton>
                    )}
                  </Box>
                  <Typography variant="h6" fontWeight={700} sx={{ mt: 1 }}>{event.title}</Typography>
                  {event.description && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{event.description}</Typography>}
                  {event.location && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
                      <LocationOn fontSize="small" color="action" />
                      <Typography variant="caption">{event.location}</Typography>
                    </Box>
                  )}
                  <Chip label={`${event.attendees?.length || 0} asistentes`} size="small" sx={{ mt: 1 }} />
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {past.length > 0 && (
        <>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Eventos Pasados</Typography>
          <Grid container spacing={2}>
            {past.map((event) => (
              <Grid item xs={12} sm={6} md={4} key={event.id}>
                <Card sx={{ opacity: 0.7 }}>
                  <CardContent>
                    <Typography variant="subtitle2" color="text.secondary">{dayjs(event.date).format('DD MMM YYYY')}</Typography>
                    <Typography variant="h6" fontWeight={700}>{event.title}</Typography>
                    {event.description && <Typography variant="body2" color="text.secondary">{event.description}</Typography>}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </>
      )}
        </>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Nuevo Evento</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}><TextField fullWidth label="Título" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Descripción" multiline rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Fecha" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required InputLabelProps={{ shrink: true }} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Hora" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} InputLabelProps={{ shrink: true }} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Ubicación" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate}>Crear Evento</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
