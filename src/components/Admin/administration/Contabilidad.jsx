import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip, Dialog, DialogTitle, DialogContent,
  DialogActions, MenuItem, Tabs, Tab, IconButton, Alert, CircularProgress
} from '@mui/material';
import { Add, TrendingUp, TrendingDown, AccountBalance, Delete } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const CATEGORIES_IN = ['Cuota de administración', 'Multa', 'Arriendo zona', 'Otro'];
const CATEGORIES_OUT = ['Servicios públicos', 'Mantenimiento', 'Nómina', 'Proveedor', 'Otro'];

export default function Contabilidad() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [entries, setEntries] = useState([]);
  const [tab, setTab] = useState(0);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ type: 'income', category: '', amount: '', description: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'accounting_entries'), where('complexId', '==', activeComplexId), orderBy('date', 'desc'));
    return onSnapshot(q, (snap) => {
      setEntries(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const incomes = entries.filter(e => e.type === 'income');
  const expenses = entries.filter(e => e.type === 'expense');
  const totalIncome = incomes.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
  const totalExpense = expenses.reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0);
  const balance = totalIncome - totalExpense;

  const filtered = tab === 0 ? entries : tab === 1 ? incomes : expenses;

  const handleCreate = async () => {
    if (!form.category || !form.amount) return;
    setError('');
    try {
      await addDoc(collection(db, 'accounting_entries'), {
        complexId: activeComplexId, ...form, amount: parseFloat(form.amount),
        createdBy: currentUser.uid, date: serverTimestamp(), createdAt: serverTimestamp()
      });
      setForm({ type: 'income', category: '', amount: '', description: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al crear registro: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este registro contable?')) return;
    setError('');
    try {
      await deleteDoc(doc(db, 'accounting_entries', id));
    } catch (err) {
      setError('Error al eliminar: ' + err.message);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Contabilidad</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>
          Nuevo Registro
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <Card><CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <TrendingUp sx={{ fontSize: 40, color: 'success.main' }} />
            <Box>
              <Typography variant="h4" fontWeight={700} color="success.main">${totalIncome.toLocaleString()}</Typography>
              <Typography variant="body2" color="text.secondary">Ingresos</Typography>
            </Box>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card><CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <TrendingDown sx={{ fontSize: 40, color: 'error.main' }} />
            <Box>
              <Typography variant="h4" fontWeight={700} color="error.main">${totalExpense.toLocaleString()}</Typography>
              <Typography variant="body2" color="text.secondary">Gastos</Typography>
            </Box>
          </CardContent></Card>
        </Grid>
        <Grid item xs={12} sm={4}>
          <Card><CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <AccountBalance sx={{ fontSize: 40, color: 'primary.main' }} />
            <Box>
              <Typography variant="h4" fontWeight={700} color={balance >= 0 ? 'success.main' : 'error.main'}>${balance.toLocaleString()}</Typography>
              <Typography variant="body2" color="text.secondary">Balance</Typography>
            </Box>
          </CardContent></Card>
        </Grid>
      </Grid>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Tabs value={tab} onChange={(e, v) => setTab(v)}>
            <Tab label="Todos" />
            <Tab label={`Ingresos (${incomes.length})`} />
            <Tab label={`Gastos (${expenses.length})`} />
          </Tabs>
        </CardContent>
      </Card>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Tipo</TableCell>
              <TableCell>Categoría</TableCell>
              <TableCell>Monto</TableCell>
              <TableCell>Descripción</TableCell>
              <TableCell>Fecha</TableCell>
              <TableCell>Acciones</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow><TableCell colSpan={6} align="center">Sin registros contables</TableCell></TableRow>
            ) : filtered.map((entry) => (
              <TableRow key={entry.id} hover>
                <TableCell>
                  <Chip icon={entry.type === 'income' ? <TrendingUp /> : <TrendingDown />}
                    label={entry.type === 'income' ? 'Ingreso' : 'Gasto'}
                    color={entry.type === 'income' ? 'success' : 'error'} size="small" />
                </TableCell>
                <TableCell>{entry.category}</TableCell>
                <TableCell><strong>${(entry.amount || 0).toLocaleString()}</strong></TableCell>
                <TableCell>{entry.description || '-'}</TableCell>
                <TableCell>{entry.createdAt ? dayjs(entry.createdAt.toDate()).format('DD/MM/YY') : '-'}</TableCell>
                <TableCell>
                  <IconButton color="error" size="small" onClick={() => handleDelete(entry.id)} title="Eliminar">
                    <Delete fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
        </>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Nuevo Registro Contable</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={6}>
              <TextField fullWidth select label="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, category: '' })}>
                <MenuItem value="income">Ingreso</MenuItem>
                <MenuItem value="expense">Gasto</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth select label="Categoría" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required>
                {(form.type === 'income' ? CATEGORIES_IN : CATEGORIES_OUT).map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}><TextField fullWidth label="Monto" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required InputProps={{ startAdornment: '$' }} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Descripción" multiline rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate}>Registrar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
