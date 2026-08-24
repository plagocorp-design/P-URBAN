import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip, TextField, Grid,
  Avatar, CircularProgress
} from '@mui/material';
import { Person, Settings, Security, Inventory2, EventSeat } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const ACTION_ICONS = {
  create: <Person color="success" />,
  update: <Settings color="primary" />,
  delete: <Security color="error" />,
  login: <Person color="info" />,
  package: <Inventory2 color="warning" />,
  reservation: <EventSeat color="secondary" />,
};

export default function Auditoria() {
  const { activeComplexId } = useAuth();
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'audit_logs'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const filtered = logs.filter(log => {
    if (search) {
      const s = search.toLowerCase();
      return (log.action || '').toLowerCase().includes(s) ||
        (log.userEmail || '').toLowerCase().includes(s) ||
        (log.details || '').toLowerCase().includes(s);
    }
    return true;
  });

  const getActionColor = (action) => {
    if (!action) return 'default';
    const a = action.toLowerCase();
    if (a.includes('create') || a.includes('crear')) return 'success';
    if (a.includes('update') || a.includes('actualizar')) return 'primary';
    if (a.includes('delete') || a.includes('eliminar')) return 'error';
    if (a.includes('login') || a.includes('acceso')) return 'info';
    return 'default';
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Auditoría</Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={8}>
              <TextField fullWidth size="small" placeholder="Buscar por acción, usuario o detalles..."
                value={search} onChange={(e) => setSearch(e.target.value)} />
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography variant="body2" color="text.secondary">{filtered.length} registros</Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Fecha/Hora</TableCell>
              <TableCell>Usuario</TableCell>
              <TableCell>Acción</TableCell>
              <TableCell>Detalles</TableCell>
              <TableCell>IP</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={5} align="center">Sin registros de auditoría</TableCell></TableRow>
            ) : filtered.map((log) => (
              <TableRow key={log.id} hover>
                <TableCell>
                  <Typography variant="body2">
                    {log.createdAt ? dayjs(log.createdAt.toDate()).format('DD/MM/YY HH:mm:ss') : '-'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Avatar sx={{ width: 28, height: 28, fontSize: 11, bgcolor: 'primary.main' }}>
                      {(log.userEmail || '?')[0]}
                    </Avatar>
                    <Typography variant="body2">{log.userEmail || 'Sistema'}</Typography>
                  </Box>
                </TableCell>
                <TableCell>
                  <Chip label={log.action || 'N/A'} color={getActionColor(log.action)} size="small" />
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {log.details || '-'}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" color="text.secondary">{log.ip || '-'}</Typography>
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
