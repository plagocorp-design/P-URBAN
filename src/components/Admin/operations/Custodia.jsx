import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, MenuItem, Alert, CircularProgress
} from '@mui/material';
import { Add, Inventory, CheckCircle, Search, Edit } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const ITEM_TYPES = ['Documento', 'Llave', 'Electrónico', 'Ropa', 'Medicamento', 'Paquete', 'Otro'];
const CUSTODY_STATUS = ['En custodia', 'Entregado', 'Reclamado', 'Vencido'];

export default function Custodia() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [items, setItems] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({ description: '', type: '', ownerName: '', tower: '', apartment: '', notes: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'custody_items'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const handleCreate = async () => {
    if (!form.description || !form.type) return;
    setError('');
    try {
      await addDoc(collection(db, 'custody_items'), {
        complexId: activeComplexId, ...form, status: 'En custodia',
        receivedBy: currentUser.uid, receiverName: (userProfile?.name || userProfile?.displayName || ''),
        createdAt: serverTimestamp()
      });
      setForm({ description: '', type: '', ownerName: '', tower: '', apartment: '', notes: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al guardar: ' + err.message);
    }
  };

  const handleDeliver = async (id) => {
    setError('');
    try {
      await updateDoc(doc(db, 'custody_items', id), {
        status: 'Entregado', deliveredTo: currentUser.uid, deliveredAt: serverTimestamp()
      });
    } catch (err) {
      setError('Error al entregar: ' + err.message);
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setForm({ description: item.description || '', type: item.type || '', ownerName: item.ownerName || '', tower: item.tower || '', apartment: item.apartment || '', notes: item.notes || '' });
    setError('');
    setOpenEditDialog(true);
  };

  const handleUpdate = async () => {
    if (!form.description || !form.type) return;
    setError('');
    try {
      await updateDoc(doc(db, 'custody_items', editingItem.id), {
        description: form.description, type: form.type, ownerName: form.ownerName,
        tower: form.tower, apartment: form.apartment, notes: form.notes
      });
      setOpenEditDialog(false);
      setEditingItem(null);
      setForm({ description: '', type: '', ownerName: '', tower: '', apartment: '', notes: '' });
    } catch (err) {
      setError('Error al actualizar: ' + err.message);
    }
  };

  const statusColor = { 'En custodia': 'warning', 'Entregado': 'success', 'Reclamado': 'info', 'Vencido': 'error' };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Custodia</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => { setError(''); setOpenDialog(true); }}>
          Recibir Objeto
        </Button>
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={3}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700}>{items.filter(i => i.status === 'En custodia').length}</Typography>
            <Typography variant="body2" color="text.secondary">En Custodia</Typography>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={3}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700} color="success.main">{items.filter(i => i.status === 'Entregado').length}</Typography>
            <Typography variant="body2" color="text.secondary">Entregados</Typography>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={3}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700} color="info.main">{items.filter(i => i.status === 'Reclamado').length}</Typography>
            <Typography variant="body2" color="text.secondary">Reclamados</Typography>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={3}>
          <Card><CardContent>
            <Typography variant="h3" fontWeight={700} color="error.main">{items.filter(i => i.status === 'Vencido').length}</Typography>
            <Typography variant="body2" color="text.secondary">Vencidos</Typography>
          </CardContent></Card>
        </Grid>
      </Grid>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Descripción</TableCell>
              <TableCell>Tipo</TableCell>
              <TableCell>Propietario</TableCell>
              <TableCell>Torres/Apto</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.length === 0 ? (
              <TableRow><TableCell colSpan={7} align="center">Sin objetos en custodia</TableCell></TableRow>
            ) : items.map((item) => (
              <TableRow key={item.id} hover>
                <TableCell><strong>{item.description}</strong></TableCell>
                <TableCell><Chip label={item.type} size="small" /></TableCell>
                <TableCell>{item.ownerName || '-'}</TableCell>
                <TableCell>{item.tower && item.apartment ? `${item.tower}-${item.apartment}` : '-'}</TableCell>
                <TableCell><Chip label={item.status} color={statusColor[item.status] || 'default'} size="small" /></TableCell>
                <TableCell>{item.createdAt ? dayjs(item.createdAt.toDate()).format('DD/MM/YY') : '-'}</TableCell>
                <TableCell>
                  {item.status === 'En custodia' && (
                    <>
                      <IconButton color="primary" size="small" onClick={() => handleEdit(item)} title="Editar">
                        <Edit fontSize="small" />
                      </IconButton>
                      <IconButton color="success" size="small" onClick={() => handleDeliver(item.id)} title="Entregar">
                        <CheckCircle />
                      </IconButton>
                    </>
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
        <DialogTitle>Recibir Objeto en Custodia</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}><TextField fullWidth label="Descripción del objeto" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required /></Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} required>
                {ITEM_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6}><TextField fullWidth label="Nombre del propietario" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Torre" value={form.tower} onChange={(e) => setForm({ ...form, tower: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Apartamento" value={form.apartment} onChange={(e) => setForm({ ...form, apartment: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Notas" multiline rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate}>Registrar</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={openEditDialog} onClose={() => setOpenEditDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Editar Objeto en Custodia</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}><TextField fullWidth label="Descripción del objeto" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required /></Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} required>
                {ITEM_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6}><TextField fullWidth label="Nombre del propietario" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Torre" value={form.tower} onChange={(e) => setForm({ ...form, tower: e.target.value })} /></Grid>
            <Grid item xs={6}><TextField fullWidth label="Apartamento" value={form.apartment} onChange={(e) => setForm({ ...form, apartment: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Notas" multiline rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenEditDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleUpdate}>Guardar Cambios</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
