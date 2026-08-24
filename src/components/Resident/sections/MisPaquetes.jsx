import React, { useState, useEffect } from 'react';
import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, CircularProgress } from '@mui/material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function MisPaquetes() {
  const { activeComplexId, userProfile } = useAuth();
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId || !userProfile) return;
    const q = query(collection(db, 'packages'), where('complexId', '==', activeComplexId),
      where('tower', '==', userProfile.tower), where('apartment', '==', userProfile.apartment),
      orderBy('receivedAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setPackages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId, userProfile]);

  const statusColor = { 'Pending Pickup': 'warning', 'Awaiting Confirmation': 'info', 'Delivered': 'success', 'Closed': 'success', 'Returned': 'error' };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Mis Paquetes</Typography>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Transportadora</TableCell>
              <TableCell>Tracking</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Recibido</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {packages.length === 0 ? (
              <TableRow><TableCell colSpan={4} align="center">Sin paquetes registrados para tu apartamento</TableCell></TableRow>
            ) : packages.map((pkg) => (
              <TableRow key={pkg.id} hover>
                <TableCell>{pkg.carrier || '-'}</TableCell>
                <TableCell>{pkg.trackingCode || '-'}</TableCell>
                <TableCell><Chip label={pkg.status} color={statusColor[pkg.status] || 'default'} size="small" /></TableCell>
                <TableCell>{pkg.receivedAt ? dayjs(pkg.receivedAt.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      )}
    </Box>
  );
}
