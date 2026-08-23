import React, { useState, useEffect } from 'react';
import { Box, Typography, Card, CardContent, Grid } from '@mui/material';
import { Inventory2, EventSeat, Pets, Forum } from '@mui/icons-material';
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

export default function HomeResident() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [metrics, setMetrics] = useState({ packages: 0, reservations: 0, pets: 0, posts: 0 });

  useEffect(() => {
    if (!activeComplexId || !userProfile) return;
    const uid = currentUser.uid;

    const unsub1 = onSnapshot(query(collection(db, 'packages'), where('complexId', '==', activeComplexId), where('status', 'in', ['Pending Pickup', 'Awaiting Confirmation'])), (snap) => {
      const myPkgs = snap.docs.filter(d => {
        const data = d.data();
        return data.tower === userProfile.tower && data.apartment === userProfile.apartment;
      });
      setMetrics(prev => ({ ...prev, packages: myPkgs.length }));
    });

    const unsub2 = onSnapshot(query(collection(db, 'reservations'), where('complexId', '==', activeComplexId), where('userId', '==', uid), where('status', '==', 'confirmed')), (snap) => {
      setMetrics(prev => ({ ...prev, reservations: snap.size }));
    });

    const unsub3 = onSnapshot(query(collection(db, 'pets'), where('complexId', '==', activeComplexId), where('ownerId', '==', uid)), (snap) => {
      setMetrics(prev => ({ ...prev, pets: snap.size }));
    });

    const unsub4 = onSnapshot(query(collection(db, 'community_posts'), where('complexId', '==', activeComplexId)), (snap) => {
      setMetrics(prev => ({ ...prev, posts: snap.size }));
    });

    return () => { unsub1(); unsub2(); unsub3(); unsub4(); };
  }, [activeComplexId, userProfile, currentUser]);

  return (
    <Grid container spacing={3}>
      <Grid item xs={12} sm={6} md={3}>
        <MetricCard icon={<Inventory2 sx={{ color: 'white' }} />} title="Paquetes pendientes" value={metrics.packages} color="#4A90E2" />
      </Grid>
      <Grid item xs={12} sm={6} md={3}>
        <MetricCard icon={<EventSeat sx={{ color: 'white' }} />} title="Mis reservas" value={metrics.reservations} color="#28A745" />
      </Grid>
      <Grid item xs={12} sm={6} md={3}>
        <MetricCard icon={<Pets sx={{ color: 'white' }} />} title="Mis mascotas" value={metrics.pets} color="#FFC107" />
      </Grid>
      <Grid item xs={12} sm={6} md={3}>
        <MetricCard icon={<Forum sx={{ color: 'white' }} />} title="Publicaciones" value={metrics.posts} color="#DC3545" />
      </Grid>
    </Grid>
  );
}
