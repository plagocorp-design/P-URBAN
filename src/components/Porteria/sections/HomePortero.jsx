import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, Card, CardContent, Grid, CircularProgress } from '@mui/material';
import { Inventory2, DirectionsCar, Phone } from '@mui/icons-material';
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

export default function HomePortero() {
  const { activeComplexId } = useAuth();
  const [metrics, setMetrics] = useState({ packages: 0, vehicles: 0, calls: 0 });
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(new Set());

  useEffect(() => {
    if (!activeComplexId) return;

    const unsub1 = onSnapshot(query(collection(db, 'packages'), where('complexId', '==', activeComplexId), where('status', 'in', ['Pending Pickup', 'Unidentified'])), (snap) => {
      setMetrics(prev => ({ ...prev, packages: snap.size }));
      loadedRef.current.add('packages');
      if (loadedRef.current.size >= 3) setLoading(false);
    });

    const unsub2 = onSnapshot(query(collection(db, 'parking_entries'), where('complexId', '==', activeComplexId), where('status', '==', 'active')), (snap) => {
      setMetrics(prev => ({ ...prev, vehicles: snap.size }));
      loadedRef.current.add('vehicles');
      if (loadedRef.current.size >= 3) setLoading(false);
    });

    const unsub3 = onSnapshot(query(collection(db, 'citofony_calls'), where('complexId', '==', activeComplexId)), (snap) => {
      setMetrics(prev => ({ ...prev, calls: snap.size }));
      loadedRef.current.add('calls');
      if (loadedRef.current.size >= 3) setLoading(false);
    });

    return () => { unsub1(); unsub2(); unsub3(); };
  }, [activeComplexId]);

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
          <Grid item xs={12} sm={4}>
            <MetricCard icon={<Inventory2 sx={{ color: 'white' }} />} title="Paquetes pendientes" value={metrics.packages} color="#4A90E2" />
          </Grid>
          <Grid item xs={12} sm={4}>
            <MetricCard icon={<DirectionsCar sx={{ color: 'white' }} />} title="Vehículos activos" value={metrics.vehicles} color="#28A745" />
          </Grid>
          <Grid item xs={12} sm={4}>
            <MetricCard icon={<Phone sx={{ color: 'white' }} />} title="Llamadas registradas" value={metrics.calls} color="#FFC107" />
          </Grid>
        </>
      )}
    </Grid>
  );
}
