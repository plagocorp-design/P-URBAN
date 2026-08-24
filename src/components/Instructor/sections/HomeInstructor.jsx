import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, Card, CardContent, Grid, CircularProgress } from '@mui/material';
import { EventSeat, People } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';

function MetricCard({ icon, title, value, color }) {
  return (
    <Card>
      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ bgcolor: color, borderRadius: 2, p: 1.5, display: 'flex' }}>{icon}</Box>
        <Box>
          <Typography variant="h4" fontWeight={700}>{value}</Typography>
          <Typography variant="body2" color="text.secondary">{title}</Typography>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function HomeInstructor() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [metrics, setMetrics] = useState({ zones: 0, reservations: 0 });
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(new Set());

  useEffect(() => {
    if (!activeComplexId || !currentUser) return;

    const unsub1 = onSnapshot(query(collection(db, 'zones'), where('complexId', '==', activeComplexId), where('instructorId', '==', currentUser.uid)), (snap) => {
      setMetrics(prev => ({ ...prev, zones: snap.size }));
      loadedRef.current.add('zones');
      if (loadedRef.current.size >= 2) setLoading(false);
    });

    const unsub2 = onSnapshot(query(collection(db, 'reservations'), where('complexId', '==', activeComplexId), where('instructorId', '==', currentUser.uid), where('status', '==', 'confirmed')), (snap) => {
      setMetrics(prev => ({ ...prev, reservations: snap.size }));
      loadedRef.current.add('reservations');
      if (loadedRef.current.size >= 2) setLoading(false);
    });

    return () => { unsub1(); unsub2(); };
  }, [activeComplexId, currentUser]);

  return (
    <Grid container spacing={3}>
      {loading ? (
        <Grid item xs={12}>
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        </Grid>
      ) : (
        <>
          <Grid item xs={12} sm={6}>
            <MetricCard icon={<EventSeat sx={{ color: 'white' }} />} title="Mis Zonas Asignadas" value={metrics.zones} color="#4A90E2" />
          </Grid>
          <Grid item xs={12} sm={6}>
            <MetricCard icon={<People sx={{ color: 'white' }} />} title="Reservas Activas" value={metrics.reservations} color="#28A745" />
          </Grid>
        </>
      )}
    </Grid>
  );
}
