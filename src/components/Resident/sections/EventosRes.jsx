import React, { useState, useEffect } from 'react';
import { Box, Typography, Card, CardContent, Grid, Avatar, Button, Chip, Alert } from '@mui/material';
import { Event, LocationOn, CheckCircle } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, updateDoc, doc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function EventosRes() {
  const { activeComplexId, currentUser } = useAuth();
  const [events, setEvents] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'events'), where('complexId', '==', activeComplexId), orderBy('date', 'asc'));
    return onSnapshot(q, (snap) => setEvents(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [activeComplexId]);

  const handleRSVP = async (eventId, attending) => {
    setError('');
    try {
      await updateDoc(doc(db, 'events', eventId), {
        attendees: attending ? arrayRemove(currentUser.uid) : arrayUnion(currentUser.uid)
      });
    } catch (err) {
      setError('Error al confirmar asistencia: ' + err.message);
    }
  };

  const upcoming = events.filter(e => dayjs(e.date).isAfter(dayjs().subtract(1, 'day').endOf('day')));
  const past = events.filter(e => dayjs(e.date).isBefore(dayjs().startOf('day')));

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Eventos</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Próximos</Typography>
      {upcoming.length === 0 ? (
        <Card sx={{ mb: 3 }}><CardContent><Typography color="text.secondary" align="center">Sin eventos próximos</Typography></CardContent></Card>
      ) : (
        <Grid container spacing={2} sx={{ mb: 4 }}>
          {upcoming.map((event) => {
            const isAttending = event.attendees?.includes(currentUser?.uid);
            return (
              <Grid item xs={12} sm={6} md={4} key={event.id}>
                <Card sx={{ height: '100%' }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1 }}>
                      <Avatar sx={{ bgcolor: 'primary.main', width: 40, height: 40 }}><Event /></Avatar>
                      <Box>
                        <Typography variant="subtitle2" color="primary">{dayjs(event.date).format('DD MMM')}</Typography>
                        <Typography variant="caption" color="text.secondary">{event.time || ''}</Typography>
                      </Box>
                    </Box>
                    <Typography variant="h6" fontWeight={700}>{event.title}</Typography>
                    {event.description && <Typography variant="body2" color="text.secondary">{event.description}</Typography>}
                    {event.location && <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}><LocationOn fontSize="small" color="action" /><Typography variant="caption">{event.location}</Typography></Box>}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2 }}>
                      <Chip label={`${event.attendees?.length || 0} asistentes`} size="small" />
                      <Button size="small" variant={isAttending ? 'outlined' : 'contained'} color={isAttending ? 'success' : 'primary'}
                        startIcon={isAttending ? <CheckCircle /> : null}
                        onClick={() => handleRSVP(event.id, isAttending)}>
                        {isAttending ? 'Asistiré' : 'Asistir'}
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}
      {past.length > 0 && (
        <>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Pasados</Typography>
          <Grid container spacing={2}>
            {past.map((event) => (
              <Grid item xs={12} sm={6} md={4} key={event.id}>
                <Card sx={{ opacity: 0.7 }}><CardContent>
                  <Typography variant="subtitle2" color="text.secondary">{dayjs(event.date).format('DD MMM YYYY')}</Typography>
                  <Typography variant="h6" fontWeight={700}>{event.title}</Typography>
                  <Chip label={`${event.attendees?.length || 0} asistentes`} size="small" sx={{ mt: 1 }} />
                </CardContent></Card>
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </Box>
  );
}
