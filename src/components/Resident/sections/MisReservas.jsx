import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, CircularProgress } from '@mui/material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';

export default function MisReservas() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [reservations, setReservations] = useState([]);
  const [zones, setZones] = useState({});
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(new Set());

  useEffect(() => {
    if (!activeComplexId || !userProfile) return;

    const unsubZones = onSnapshot(query(collection(db, 'zones'), where('complexId', '==', activeComplexId)), (snap) => {
      const z = {};
      snap.docs.forEach(d => { z[d.id] = d.data().name; });
      setZones(z);
      loadedRef.current.add('zones');
      if (loadedRef.current.size >= 2) setLoading(false);
    });

    const unsubRes = onSnapshot(
      query(collection(db, 'reservations'), where('complexId', '==', activeComplexId), where('userId', '==', currentUser.uid), orderBy('date', 'desc')),
      (snap) => {
        setReservations(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        loadedRef.current.add('reservations');
        if (loadedRef.current.size >= 2) setLoading(false);
      }
    );

    return () => { unsubZones(); unsubRes(); };
  }, [activeComplexId, userProfile, currentUser]);

  const statusColor = { confirmed: 'success', cancelled: 'error', pending: 'warning' };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Mis Reservas</Typography>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Zona</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Hora</TableCell>
              <TableCell>Estado</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {reservations.length === 0 ? (
              <TableRow><TableCell colSpan={4} align="center">Sin reservas realizadas</TableCell></TableRow>
            ) : reservations.map((res) => (
              <TableRow key={res.id} hover>
                <TableCell><strong>{zones[res.zoneId] || res.zoneId}</strong></TableCell>
                <TableCell>{res.date || '-'}</TableCell>
                <TableCell>{res.startTime} - {res.endTime || ''}</TableCell>
                <TableCell><Chip label={res.status} color={statusColor[res.status] || 'default'} size="small" /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      )}
    </Box>
  );
}
