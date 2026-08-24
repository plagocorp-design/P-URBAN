import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Dialog, DialogTitle,
  DialogContent, DialogActions, Radio, RadioGroup, FormControlLabel, FormControl,
  LinearProgress, Chip, IconButton, Alert, CircularProgress
} from '@mui/material';
import { Add, HowToVote, BarChart, Delete } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, doc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function Encuestas() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [polls, setPolls] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [openVoteDialog, setOpenVoteDialog] = useState(null);
  const [selectedOption, setSelectedOption] = useState('');
  const [form, setForm] = useState({ question: '', options: ['', ''], expiresAt: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'polls'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setPolls(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const activePolls = polls.filter(p => !p.expiresAt || dayjs(p.expiresAt.toDate()).isAfter(dayjs()));
  const closedPolls = polls.filter(p => p.expiresAt && dayjs(p.expiresAt.toDate()).isBefore(dayjs()));

  const handleCreate = async () => {
    if (!form.question || form.options.filter(o => o.trim()).length < 2) return;
    setError('');
    try {
      await addDoc(collection(db, 'polls'), {
        complexId: activeComplexId, question: form.question,
        options: form.options.filter(o => o.trim()),
        expiresAt: form.expiresAt ? new Date(form.expiresAt) : null,
        votes: {}, createdBy: currentUser.uid, creatorName: (userProfile?.name || userProfile?.displayName || ''),
        createdAt: serverTimestamp()
      });
      setForm({ question: '', options: ['', ''], expiresAt: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al crear encuesta: ' + err.message);
    }
  };

  const handleVote = async (pollId) => {
    if (!selectedOption) return;
    setError('');
    try {
      await updateDoc(doc(db, 'polls', pollId), {
        [`votes.${currentUser.uid}`]: { option: selectedOption, name: (userProfile?.name || userProfile?.displayName || ''), votedAt: new Date().toISOString() }
      });
      setOpenVoteDialog(null);
      setSelectedOption('');
    } catch (err) {
      setError('Error al votar: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Estás seguro de eliminar esta encuesta?')) return;
    setError('');
    try {
      await deleteDoc(doc(db, 'polls', id));
    } catch (err) {
      setError('Error al eliminar encuesta: ' + err.message);
    }
  };

  const addOption = () => setForm({ ...form, options: [...form.options, ''] });
  const updateOption = (index, value) => {
    const opts = [...form.options]; opts[index] = value; setForm({ ...form, options: opts });
  };

  const getResults = (poll) => {
    const results = {};
    (poll.options || []).forEach(opt => results[opt] = 0);
    Object.values(poll.votes || {}).forEach(v => { if (results[v.option] !== undefined) results[v.option]++; });
    return results;
  };

  const renderPoll = (poll, isActive) => {
    const results = getResults(poll);
    const totalVotes = Object.keys(poll.votes || {}).length;
    const hasVoted = poll.votes?.[currentUser?.uid];

    return (
      <Card key={poll.id} sx={{ mb: 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Typography variant="h6" fontWeight={700}>{poll.question}</Typography>
            <Box>
              {userProfile?.role === 'admin' && <IconButton size="small" onClick={() => handleDelete(poll.id)}><Delete fontSize="small" /></IconButton>}
              {!hasVoted && isActive && <Button size="small" startIcon={<HowToVote />} onClick={() => setOpenVoteDialog(poll)}>Votar</Button>}
              {hasVoted && <Chip label="Votado" color="success" size="small" />}
            </Box>
          </Box>
          <Typography variant="caption" color="text.secondary">
            {totalVotes} votos · {poll.expiresAt ? `Expira ${dayjs(poll.expiresAt.toDate()).format('DD/MM/YY')}` : 'Sin fecha de expiración'}
          </Typography>

          <Box sx={{ mt: 2 }}>
            {Object.entries(results).map(([option, count]) => (
              <Box key={option} sx={{ mb: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                  <Typography variant="body2">{option}</Typography>
                  <Typography variant="body2" fontWeight={700}>{totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0}%</Typography>
                </Box>
                <LinearProgress variant="determinate" value={totalVotes > 0 ? (count / totalVotes) * 100 : 0}
                  sx={{ height: 8, borderRadius: 4, bgcolor: 'grey.200', '& .MuiLinearProgress-bar': { borderRadius: 4 } }} />
              </Box>
            ))}
          </Box>
        </CardContent>
      </Card>
    );
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Encuestas</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>
          Nueva Encuesta
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {activePolls.length > 0 && (
        <>
          <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Encuestas Activas</Typography>
          {activePolls.map(p => renderPoll(p, true))}
        </>
      )}

      {closedPolls.length > 0 && (
        <>
          <Typography variant="h6" fontWeight={700} sx={{ mt: 3, mb: 2 }}>Encuestas Cerradas</Typography>
          {closedPolls.map(p => renderPoll(p, false))}
        </>
      )}
        </>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Nueva Encuesta</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12}><TextField fullWidth label="Pregunta" value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} required /></Grid>
            {form.options.map((opt, i) => (
              <Grid item xs={12} key={i}>
                <TextField fullWidth size="small" placeholder={`Opción ${i + 1}`} value={opt} onChange={(e) => updateOption(i, e.target.value)} />
              </Grid>
            ))}
            <Grid item xs={12}><Button onClick={addOption} size="small">+ Agregar opción</Button></Grid>
            <Grid item xs={12}><TextField fullWidth label="Fecha de expiración (opcional)" type="datetime-local" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} InputLabelProps={{ shrink: true }} /></Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate}>Crear</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!openVoteDialog} onClose={() => setOpenVoteDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{openVoteDialog?.question}</DialogTitle>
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
