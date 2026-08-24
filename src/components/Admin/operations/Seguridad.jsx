import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, MenuItem, Avatar, Alert, CircularProgress
} from '@mui/material';
import { Add, Warning, CheckCircle, Search } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const INCIDENT_TYPES = ['Intrusión', 'Robo', 'Vandalismo', 'Emergencia médica', 'Incendio', 'Fuga de agua', 'Ruido excesivo', 'Otro'];
const SEVERITY_LEVELS = ['Baja', 'Media', 'Alta', 'Crítica'];

export default function Seguridad() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [incidents, setIncidents] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ type: '', severity: 'Media', description: '', location: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'incidents'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setIncidents(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const handleCreate = async () => {
    if (!form.type || !form.description) return;
    setError('');
    try {
      await addDoc(collection(db, 'incidents'), {
        complexId: activeComplexId, ...form, status: 'open',
        reportedBy: currentUser.uid, reporterName: (userProfile?.name || userProfile?.displayName || ''),
        createdAt: serverTimestamp()
      });
      setForm({ type: '', severity: 'Media', description: '', location: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al guardar: ' + err.message);
    }
  };

  const handleResolve = async (id) => {
    setError('');
    try {
      await updateDoc(doc(db, 'incidents', id), {
        status: 'resolved', resolvedBy: currentUser.uid, resolvedAt: serverTimestamp()
      });
    } catch (err) {
      setError('Error al resolver incidente: ' + err.message);
    }
  };

  const severityColor = { 'Baja': 'info', 'Media': 'warning', 'Alta': 'error', 'Crítica': 'error' };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Seguridad</Typography>
        <Button variant="contained" color="error" startIcon={<Warning />} onClick={() => { setError(''); setOpenDialog(true); }}>
          Reportar Incidente
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700} color="error">{incidents.filter(i => i.status === 'open').length}</Typography>
            <Typography variant="body2" color="text.secondary">Incidentes Abiertos</Typography>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700} color="warning.main">{incidents.filter(i => i.severity === 'Alta' || i.severity === 'Crítica').length}</Typography>
            <Typography variant="body2" color="text.secondary">Alta Severidad</Typography>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700} color="success.main">{incidents.filter(i => i.status === 'resolved').length}</Typography>
            <Typography variant="body2" color="text.secondary">Resueltos</Typography>
          </CardContent></Card>
        </Grid>
      </Grid>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Tipo</TableCell>
              <TableCell>Severidad</TableCell>
              <TableCell>Descripción</TableCell>
              <TableCell>Ubicación</TableCell>
              <TableCell>Reportado por</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {incidents.length === 0 ? (
              <TableRow><TableCell colSpan={8} align="center">Sin incidentes reportados</TableCell></TableRow>
            ) : incidents.map((inc) => (
              <TableRow key={inc.id} hover>
                <TableCell><strong>{inc.type}</strong></TableCell>
                <TableCell><Chip label={inc.severity} color={severityColor[inc.severity] || 'default'} size="small" /></TableCell>
                <TableCell>{inc.description}</TableCell>
                <TableCell>{inc.location || '-'}</TableCell>
                <TableCell>{inc.reporterName || '-'}</TableCell>
                <TableCell>{inc.createdAt ? dayjs(inc.createdAt.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell>
                <TableCell><Chip label={inc.status === 'open' ? 'Abierto' : 'Resuelto'} color={inc.status === 'open' ? 'error' : 'success'} size="small" /></TableCell>
                <TableCell>
                  {inc.status === 'open' && (
                    <IconButton color="success" size="small" onClick={() => handleResolve(inc.id)}>
                      <CheckCircle />
                    </IconButton>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
        </>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Reportar Incidente de Seguridad</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}>
              <TextField fullWidth select label="Tipo de incidente" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} required>
                {INCIDENT_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Severidad" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                {SEVERITY_LEVELS.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Descripción" multiline rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Ubicación" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Ej: Torre A, Parqueadero 3, Área común" />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleCreate}>Reportar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
