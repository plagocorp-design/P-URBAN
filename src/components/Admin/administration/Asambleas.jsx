import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Paper, Chip, IconButton, Dialog, DialogTitle,
  DialogContent, DialogActions, MenuItem, Tabs, Tab, Radio, RadioGroup, FormControlLabel, FormControl, FormLabel, Alert, CircularProgress
} from '@mui/material';
import { Add, HowToVote, CheckCircle, Groups } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function Asambleas() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [assemblies, setAssemblies] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [openVoteDialog, setOpenVoteDialog] = useState(null);
  const [selectedOption, setSelectedOption] = useState('');
  const [tab, setTab] = useState(0);
  const [form, setForm] = useState({ title: '', description: '', date: '', options: ['', ''] });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'assemblies'), where('complexId', '==', activeComplexId), orderBy('date', 'desc'));
    return onSnapshot(q, (snap) => {
      setAssemblies(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const activeAssemblies = assemblies.filter(a => a.status === 'active');
  const closedAssemblies = assemblies.filter(a => a.status === 'closed');

  const handleCreate = async () => {
    if (!form.title || !form.date) return;
    setError('');
    try {
      const validOptions = form.options.filter(o => o.trim());
      await addDoc(collection(db, 'assemblies'), {
        complexId: activeComplexId, title: form.title, description: form.description,
        date: form.date, options: validOptions, status: 'active',
        createdBy: currentUser.uid, creatorName: (userProfile?.name || userProfile?.displayName || ''),
        votes: {}, createdAt: serverTimestamp()
      });
      setForm({ title: '', description: '', date: '', options: ['', ''] });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al crear asamblea: ' + err.message);
    }
  };

  const handleVote = async (assemblyId) => {
    if (!selectedOption) return;
    setError('');
    try {
      await updateDoc(doc(db, 'assemblies', assemblyId), {
        [`votes.${currentUser.uid}`]: { option: selectedOption, votedAt: new Date().toISOString(), name: (userProfile?.name || userProfile?.displayName || '') }
      });
      setOpenVoteDialog(null);
      setSelectedOption('');
    } catch (err) {
      setError('Error al votar: ' + err.message);
    }
  };

  const handleClose = async (id) => {
    if (!window.confirm('¿Cerrar esta asamblea?')) return;
    setError('');
    try {
      await updateDoc(doc(db, 'assemblies', id), { status: 'closed', closedAt: serverTimestamp() });
    } catch (err) {
      setError('Error al cerrar asamblea: ' + err.message);
    }
  };

  const addOption = () => setForm({ ...form, options: [...form.options, ''] });
  const updateOption = (index, value) => {
    const newOptions = [...form.options]; newOptions[index] = value; setForm({ ...form, options: newOptions });
  };

  const getResults = (assembly) => {
    const votes = assembly.votes || {};
    const results = {};
    (assembly.options || []).forEach(opt => results[opt] = 0);
    Object.values(votes).forEach(v => { if (results[v.option] !== undefined) results[v.option]++; });
    return results;
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Asambleas</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>
          Nueva Asamblea
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Card sx={{ mb: 3 }}>
        <CardContent>
          <Tabs value={tab} onChange={(e, v) => setTab(v)}>
            <Tab label={`Activas (${activeAssemblies.length})`} />
            <Tab label={`Cerradas (${closedAssemblies.length})`} />
          </Tabs>
        </CardContent>
      </Card>

      {(tab === 0 ? activeAssemblies : closedAssemblies).map((assembly) => {
        const results = getResults(assembly);
        const totalVotes = Object.keys(assembly.votes || {}).length;
        const hasVoted = assembly.votes?.[currentUser?.uid];

        return (
          <Card key={assembly.id} sx={{ mb: 2 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Box>
                  <Typography variant="h6" fontWeight={700}>{assembly.title}</Typography>
                  <Typography variant="body2" color="text.secondary">{assembly.description}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {assembly.date} · Creada por {assembly.creatorName} · {totalVotes} votos
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  {!hasVoted && assembly.status === 'active' && (
                    <Button variant="outlined" startIcon={<HowToVote />} onClick={() => setOpenVoteDialog(assembly)}>
                      Votar
                    </Button>
                  )}
                  {hasVoted && <Chip icon={<CheckCircle />} label="Votado" color="success" size="small" />}
                  {assembly.status === 'active' && (
                    <Button variant="outlined" color="error" size="small" onClick={() => handleClose(assembly.id)}>Cerrar</Button>
                  )}
                </Box>
              </Box>

              <Grid container spacing={1}>
                {Object.entries(results).map(([option, count]) => (
                  <Grid item xs={12} sm={6} key={option}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="body2" sx={{ minWidth: 150 }}>{option}</Typography>
                      <Box sx={{ flex: 1, bgcolor: 'grey.200', borderRadius: 1, height: 24, overflow: 'hidden' }}>
                        <Box sx={{ width: `${totalVotes > 0 ? (count / totalVotes) * 100 : 0}%`, bgcolor: 'primary.main', height: '100%', borderRadius: 1 }} />
                      </Box>
                      <Typography variant="body2" fontWeight={700}>{count}</Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        );
      })}
        </>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Nueva Asamblea</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}><TextField fullWidth label="Título" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Descripción" multiline rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Grid>
            <Grid item xs={12}><TextField fullWidth label="Fecha" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required InputLabelProps={{ shrink: true }} /></Grid>
            <Grid item xs={12}><Typography variant="subtitle2">Opciones de voto</Typography></Grid>
            {form.options.map((opt, i) => (
              <Grid item xs={12} key={i}>
                <TextField fullWidth size="small" placeholder={`Opción ${i + 1}`} value={opt} onChange={(e) => updateOption(i, e.target.value)} />
              </Grid>
            ))}
            <Grid item xs={12}><Button onClick={addOption} size="small">+ Agregar opción</Button></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate}>Crear</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!openVoteDialog} onClose={() => setOpenVoteDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Votar: {openVoteDialog?.title}</DialogTitle>
        <DialogContent>
          <FormControl component="fieldset">
            <RadioGroup value={selectedOption} onChange={(e) => setSelectedOption(e.target.value)}>
              {(openVoteDialog?.options || []).map((opt) => (
                <FormControlLabel key={opt} value={opt} control={<Radio />} label={opt} />
              ))}
            </RadioGroup>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenVoteDialog(null)}>Cancelar</Button>
          <Button variant="contained" onClick={() => handleVote(openVoteDialog?.id)} disabled={!selectedOption}>Votar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
