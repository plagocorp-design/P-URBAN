import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, MenuItem, Avatar, Tabs, Tab, Alert, CircularProgress
} from '@mui/material';
import { Add, People, Edit, Block, CheckCircle, Search } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, doc, serverTimestamp, getDocs } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const ROLES = ['admin', 'instructor', 'portero', 'resident'];

export default function Usuarios() {
  const { activeComplexId, userProfile } = useAuth();
  const [users, setUsers] = useState([]);
  const [towers, setTowers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', role: 'resident', tower: '', apartment: '', phone: '' });
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'users'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  useEffect(() => {
    if (!activeComplexId) return;
    const loadTowers = async () => {
      const snap = await getDocs(query(collection(db, 'complexes'), where('__name__', '==', activeComplexId)));
      if (!snap.empty) {
        const data = snap.docs[0].data();
        setTowers(data.towers || ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
      } else {
        setTowers(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
      }
    };
    loadTowers();
  }, [activeComplexId]);

  const filtered = users.filter(u => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (search) {
      const s = search.toLowerCase();
      return (u.name || '').toLowerCase().includes(s) || (u.email || '').toLowerCase().includes(s);
    }
    return true;
  });

  const handleCreate = async () => {
    if (!form.name || !form.email) return;
    setCreating(true);
    setMsg('');
    try {
      const apiBase = window.location.hostname === 'localhost' ? 'http://localhost:5001/p-urban/us-central1/api' : '/api';
      const res = await fetch(`${apiBase}/admin/users/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email, name: form.name, role: form.role,
          tower: form.tower, apartment: form.apartment, phone: form.phone,
          complexId: activeComplexId
        })
      });
      const data = await res.json();
      if (data.success) {
        setMsg(`Usuario creado. Contraseña temporal: ${data.tempPassword}`);
        setForm({ name: '', email: '', role: 'resident', tower: '', apartment: '', phone: '' });
      } else {
        setMsg('Error: ' + (data.error || 'No se pudo crear'));
      }
    } catch (err) {
      setMsg('Error de conexión: ' + err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (id, currentActive) => {
    setError('');
    try {
      await updateDoc(doc(db, 'users', id), { active: !currentActive });
    } catch (err) {
      setError('Error al cambiar estado: ' + err.message);
    }
  };

  const roleColor = { admin: 'primary', instructor: 'secondary', portero: 'warning', resident: 'default' };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Usuarios</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>
          Crear Usuario
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField fullWidth size="small" placeholder="Buscar por nombre o email..." value={search} onChange={(e) => setSearch(e.target.value)}
                InputProps={{ startAdornment: <Search sx={{ mr: 1 }} /> }} />
            </Grid>
            <Grid item xs={12} md={6}>
              <Tabs value={roleFilter} onChange={(e, v) => setRoleFilter(v)} variant="scrollable" scrollButtons="auto">
                <Tab label="Todos" value="all" />
                <Tab label="Admins" value="admin" />
                <Tab label="Instructores" value="instructor" />
                <Tab label="Porteros" value="portero" />
                <Tab label="Residentes" value="resident" />
              </Tabs>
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
              <TableCell>Usuario</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Rol</TableCell>
              <TableCell>Torres/Apto</TableCell>
              <TableCell>Estado</TableCell>
              <TableCell>Creado</TableCell>
              <TableCell>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={7} align="center">Sin usuarios</TableCell></TableRow>
            ) : filtered.map((user) => (
              <TableRow key={user.id} hover>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 12 }}>
                      {(user.name || '?')[0]}
                    </Avatar>
                    <strong>{user.name || 'Sin nombre'}</strong>
                  </Box>
                </TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell><Chip label={user.role} color={roleColor[user.role] || 'default'} size="small" /></TableCell>
                <TableCell>{user.tower && user.apartment ? `${user.tower}-${user.apartment}` : '-'}</TableCell>
                <TableCell><Chip label={user.active !== false ? 'Activo' : 'Inactivo'} color={user.active !== false ? 'success' : 'default'} size="small" /></TableCell>
                <TableCell>{user.createdAt ? dayjs(user.createdAt?.toDate?.() || user.createdAt).format('DD/MM/YY') : '-'}</TableCell>
                <TableCell>
                  <IconButton size="small" onClick={() => handleToggleActive(user.id, user.active !== false)}>
                    {user.active !== false ? <Block color="error" /> : <CheckCircle color="success" />}
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Crear Nuevo Usuario</DialogTitle>
        <DialogContent>
          {msg && <Alert severity={msg.includes('Error') ? 'error' : 'success'} sx={{ mt: 1 }}>{msg}</Alert>}
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}><TextField fullWidth label="Nombre completo" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Rol" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {ROLES.map(r => <MenuItem key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6}><TextField fullWidth label="Teléfono" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Grid>
            {form.role === 'resident' && (
              <>
                <Grid item xs={6}>
                  <TextField fullWidth select label="Torre" value={form.tower} onChange={(e) => setForm({ ...form, tower: e.target.value })}>
                    {towers.map(t => <MenuItem key={t} value={t}>Torre {t}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={6}><TextField fullWidth label="Apartamento" value={form.apartment} onChange={(e) => setForm({ ...form, apartment: e.target.value })} /></Grid>
              </>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate} disabled={creating}>
            {creating ? 'Creando...' : 'Crear Usuario'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
