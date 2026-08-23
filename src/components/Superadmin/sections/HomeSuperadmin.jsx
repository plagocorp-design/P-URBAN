import React, { useState, useEffect } from 'react';
import { Box, Typography, Card, CardContent, Grid } from '@mui/material';
import { People, Assessment, Apartment } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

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

export default function HomeSuperadmin() {
  const [metrics, setMetrics] = useState({ complexes: 0, users: 0 });

  useEffect(() => {
    const unsub1 = onSnapshot(query(collection(db, 'complexes')), (snap) => {
      setMetrics(prev => ({ ...prev, complexes: snap.size }));
    });
    const unsub2 = onSnapshot(query(collection(db, 'users')), (snap) => {
      setMetrics(prev => ({ ...prev, users: snap.size }));
    });
    return () => { unsub1(); unsub2(); };
  }, []);

  return (
    <Grid container spacing={3}>
      <Grid item xs={12} sm={6}>
        <MetricCard icon={<Apartment sx={{ color: 'white' }} />} title="Conjuntos" value={metrics.complexes} color="#4A90E2" />
      </Grid>
      <Grid item xs={12} sm={6}>
        <MetricCard icon={<People sx={{ color: 'white' }} />} title="Usuarios Globales" value={metrics.users} color="#28A745" />
      </Grid>
    </Grid>
  );
}
