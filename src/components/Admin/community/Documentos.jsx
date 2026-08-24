import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, MenuItem, Chip, Alert, CircularProgress
} from '@mui/material';
import { Add, Description, Download, Delete, Visibility } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const CATEGORIES = ['Administrativo', 'Acta de asamblea', 'Reglamento', 'Contrato', 'Circular', 'Otro'];

export default function Documentos() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [docs, setDocs] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ title: '', category: '', description: '', url: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'documents'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setDocs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const handleCreate = async () => {
    if (!form.title || !form.url) return;
    setError('');
    try {
      await addDoc(collection(db, 'documents'), {
        complexId: activeComplexId, ...form,
        uploadedBy: currentUser.uid, uploaderName: (userProfile?.name || userProfile?.displayName || ''),
        createdAt: serverTimestamp()
      });
      setForm({ title: '', category: '', description: '', url: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al subir documento: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Estás seguro de eliminar este documento?')) return;
    setError('');
    try {
      await deleteDoc(doc(db, 'documents', id));
    } catch (err) {
      setError('Error al eliminar documento: ' + err.message);
    }
  };

  const catColor = { 'Administrativo': 'primary', 'Acta de asamblea': 'secondary', 'Reglamento': 'warning', 'Contrato': 'info', 'Circular': 'error', 'Otro': 'default' };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Documentos</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>
          Subir Documento
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Documento</TableCell>
              <TableCell>Categoría</TableCell>
              <TableCell>Descripción</TableCell>
              <TableCell>Subido por</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {docs.length === 0 ? (
              <TableRow><TableCell colSpan={6} align="center">Sin documentos</TableCell></TableRow>
            ) : docs.map((doc) => (
              <TableRow key={doc.id} hover>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Description color="primary" />
                    <strong>{doc.title}</strong>
                  </Box>
                </TableCell>
                <TableCell><Chip label={doc.category || 'Sin categoría'} color={catColor[doc.category] || 'default'} size="small" /></TableCell>
                <TableCell>{doc.description || '-'}</TableCell>
                <TableCell>{doc.uploaderName || '-'}</TableCell>
                <TableCell>{doc.createdAt ? dayjs(doc.createdAt.toDate()).format('DD/MM/YY') : '-'}</TableCell>
                <TableCell>
                  <IconButton size="small" href={doc.url} target="_blank"><Visibility fontSize="small" /></IconButton>
                  <IconButton size="small" href={doc.url} target="_blank" download><Download fontSize="small" /></IconButton>
                  {(doc.uploadedBy === currentUser?.uid || userProfile?.role === 'admin') && (
                    <IconButton size="small" onClick={() => handleDelete(doc.id)}><Delete fontSize="small" /></IconButton>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Subir Documento</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}><TextField fullWidth label="Título" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Categoría" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6}><TextField fullWidth label="URL del documento" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} required placeholder="https://..." /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Descripción" multiline rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate}>Subir</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
