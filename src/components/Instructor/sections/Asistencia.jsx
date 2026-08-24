import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Button, CircularProgress } from '@mui/material';
import { CheckCircle, Cancel } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, updateDoc, doc } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function Asistencia() {
  const { activeComplexId } = useAuth();
  const [reservations, setReservations] = useState([]);
  const [zones, setZones] = useState({});
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(new Set());

  useEffect(() => {
    if (!activeComplexId) return;

    const unsubZones = onSnapshot(query(collection(db, 'zones'), where('complexId', '==', activeComplexId)), (snap) => {
      const z = {};
      snap.docs.forEach(d => { z[d.id] = d.data().name; });
      setZones(z);
      loadedRef.current.add('zones');
      if (loadedRef.current.size >= 2) setLoading(false);
    });

    const unsubRes = onSnapshot(
      query(collection(db, 'reservations'), where('complexId', '==', activeComplexId), where('status', '==', 'confirmed'), orderBy('date', 'desc')),
      (snap) => {
        setReservations(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        loadedRef.current.add('reservations');
        if (loadedRef.current.size >= 2) setLoading(false);
      }
    );

    return () => { unsubZones(); unsubRes(); };
  }, [activeComplexId]);

  const handleMarkAttendance = async (id, attended) => {
    await updateDoc(doc(db, 'reservations', id), {
      status: attended ? 'attended' : 'no-show',
      attendedAt: new Date().toISOString()
    });
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Asistencia</Typography>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Residente</TableCell>
              <TableCell>Zona</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Hora</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {reservations.length === 0 ? (
              <TableRow><TableCell colSpan={6} align="center">Sin reservas activas</TableCell></TableRow>
            ) : reservations.map((res) => (
              <TableRow key={res.id} hover>
                <TableCell>{res.userName || '-'}</TableCell>
                <TableCell><strong>{zones[res.zoneId] || res.zoneId || '-'}</strong></TableCell>
                <TableCell>{res.date || '-'}</TableCell>
                <TableCell>{res.startTime} - {res.endTime || ''}</TableCell>
                <TableCell><Chip label="Confirmada" color="success" size="small" /></TableCell>
                <TableCell>
                  <IconButton color="success" size="small" onClick={() => handleMarkAttendance(res.id, true)} title="Asistió">
                    <CheckCircle />
                  </IconButton>
                  <IconButton color="error" size="small" onClick={() => handleMarkAttendance(res.id, false)} title="No asistió">
                    <Cancel />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      )}
    </Box>
  );
}
