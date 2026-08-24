import React, { useState, useEffect } from 'react';
import { Box, Typography, Card, CardContent, Grid, CircularProgress } from '@mui/material';
import { Apartment, People, Inventory2, EventSeat } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, count, getAggregateFromServer } from 'firebase/firestore';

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

export default function Metricas() {
  const [metrics, setMetrics] = useState({ complexes: 0, users: 0, packages: 0, reservations: 0 });
  const [loading, setLoading] = useState(true);

  const fetchCount = async (colName) => {
    const q = query(collection(db, colName));
    const snap = await getAggregateFromServer(q, { count: count() });
    return snap.data().count.value;
  };

  useEffect(() => {
    let cancelled = false;
    const loadMetrics = async () => {
      setLoading(true);
      try {
        const [complexes, users, packages, reservations] = await Promise.all([
          fetchCount('complexes'),
          fetchCount('users'),
          fetchCount('packages'),
          fetchCount('reservations'),
        ]);
        if (!cancelled) setMetrics({ complexes, users, packages, reservations });
      } catch (err) {
        console.error('Error fetching metrics:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadMetrics();
    return () => { cancelled = true; };
  }, []);

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Métricas Globales</Typography>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
      ) : (
        <Grid container spacing={3}>
          <Grid item xs={12} sm={6} md={3}>
            <MetricCard icon={<Apartment sx={{ color: 'white' }} />} title="Conjuntos" value={metrics.complexes} color="#4A90E2" />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <MetricCard icon={<People sx={{ color: 'white' }} />} title="Usuarios" value={metrics.users} color="#28A745" />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <MetricCard icon={<Inventory2 sx={{ color: 'white' }} />} title="Paquetes" value={metrics.packages} color="#FFC107" />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <MetricCard icon={<EventSeat sx={{ color: 'white' }} />} title="Reservas" value={metrics.reservations} color="#DC3545" />
          </Grid>
        </Grid>
      )}
    </Box>
  );
}
