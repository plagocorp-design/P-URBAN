import React, { useState, useEffect } from 'react';
import { Box, Typography, Card, CardContent, Grid } from '@mui/material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';

export default function MisZonas() {
  const { activeComplexId, userProfile } = useAuth();
  const [zones, setZones] = useState([]);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'zones'), where('complexId', '==', activeComplexId), where('instructorId', '==', userProfile?.uid));
    return onSnapshot(q, (snap) => setZones(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [activeComplexId, userProfile]);

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Mis Zonas Asignadas</Typography>
      <Grid container spacing={2}>
        {zones.length === 0 ? (
          <Grid item xs={12}><Card><CardContent><Typography color="text.secondary" align="center">No tienes zonas asignadas</Typography></CardContent></Card></Grid>
        ) : zones.map((zone) => (
          <Grid item xs={12} sm={6} md={4} key={zone.id}>
            <Card>
              <CardContent>
                <Typography variant="h6" fontWeight={700}>{zone.name}</Typography>
                <Typography variant="body2" color="text.secondary">Horario: {zone.schedule || 'No definido'}</Typography>
                <Typography variant="body2" color="text.secondary">Capacidad: {zone.capacity || 'N/A'}</Typography>
                <Typography variant="body2" color="text.secondary">Intervalo: {zone.interval || 'N/A'} min</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
