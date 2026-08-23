import React, { useState, useEffect } from 'react';
import {
  Grid, Card, CardContent, Typography, Box, Avatar, List, ListItem, ListItemAvatar, ListItemText, Divider
} from '@mui/material';
import {
  Inventory2, DirectionsCar, People, EventSeat, TrendingUp, Warning
} from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

function MetricCard({ icon, title, value, color }) {
  return (
    <Card>
      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Avatar sx={{ bgcolor: color, width: 56, height: 56 }}>{icon}</Avatar>
        <Box>
          <Typography variant="h4" fontWeight={700}>{value}</Typography>
          <Typography variant="body2" color="text.secondary">{title}</Typography>
        </Box>
      </CardContent>
    </Card>
  );
}

export default function HomeAdmin() {
  const { activeComplexId } = useAuth();
  const [metrics, setMetrics] = useState({ packages: 0, parking: 0, residents: 0, reservations: 0 });
  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    if (!activeComplexId) return;

    const unsubPackages = onSnapshot(
      query(collection(db, 'packages'), where('complexId', '==', activeComplexId), where('status', 'in', ['Pending Pickup', 'Unidentified'])),
      (snap) => setMetrics(prev => ({ ...prev, packages: snap.size }))
    );

    const unsubParking = onSnapshot(
      query(collection(db, 'parking_entries'), where('complexId', '==', activeComplexId), where('status', '==', 'active')),
      (snap) => setMetrics(prev => ({ ...prev, parking: snap.size }))
    );

    const unsubResidents = onSnapshot(
      query(collection(db, 'users'), where('complexId', '==', activeComplexId), where('role', '==', 'resident')),
      (snap) => setMetrics(prev => ({ ...prev, residents: snap.size }))
    );

    const unsubReservations = onSnapshot(
      query(collection(db, 'reservations'), where('complexId', '==', activeComplexId), where('status', '==', 'confirmed')),
      (snap) => setMetrics(prev => ({ ...prev, reservations: snap.size }))
    );

    const unsubActivity = onSnapshot(
      query(collection(db, 'audit_logs'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'), limit(10)),
      (snap) => setRecentActivity(snap.docs.map(d => ({ id: d.id, ...d.data() })))
    );

    return () => { unsubPackages(); unsubParking(); unsubResidents(); unsubReservations(); unsubActivity(); };
  }, [activeComplexId]);

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Dashboard</Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard icon={<Inventory2 />} title="Paquetes pendientes" value={metrics.packages} color="#4A90E2" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard icon={<DirectionsCar />} title="Vehículos activos" value={metrics.parking} color="#28A745" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard icon={<People />} title="Residentes" value={metrics.residents} color="#FFC107" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <MetricCard icon={<EventSeat />} title="Reservas activas" value={metrics.reservations} color="#DC3545" />
        </Grid>
      </Grid>

      <Card>
        <CardContent>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Actividad Reciente</Typography>
          {recentActivity.length === 0 ? (
            <Typography variant="body2" color="text.secondary">Sin actividad reciente</Typography>
          ) : (
            <List>
              {recentActivity.map((activity, i) => (
                <React.Fragment key={activity.id}>
                  <ListItem>
                    <ListItemAvatar>
                      <Avatar sx={{ bgcolor: 'primary.light', width: 36, height: 36 }}>
                        <TrendingUp fontSize="small" />
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={activity.action || 'Acción'}
                      secondary={`${activity.userEmail || 'Sistema'} · ${activity.createdAt ? dayjs(activity.createdAt.toDate()).format('DD/MM HH:mm') : ''}`}
                    />
                  </ListItem>
                  {i < recentActivity.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
