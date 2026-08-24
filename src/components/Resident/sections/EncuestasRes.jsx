import React, { useState, useEffect } from 'react';
import { Box, Typography, Card, CardContent, Radio, RadioGroup, FormControlLabel, Button, LinearProgress, Alert } from '@mui/material';
import { HowToVote } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, updateDoc, doc, orderBy } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function EncuestasRes() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [polls, setPolls] = useState([]);
  const [selectedOption, setSelectedOption] = useState('');
  const [votingPoll, setVotingPoll] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'polls'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => setPolls(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [activeComplexId]);

  const handleVote = async (pollId) => {
    if (!selectedOption) return;
    setError('');
    try {
      await updateDoc(doc(db, 'polls', pollId), {
        [`votes.${currentUser.uid}`]: { option: selectedOption, name: (userProfile?.name || userProfile?.displayName || ''), votedAt: new Date().toISOString() }
      });
      setVotingPoll(null);
      setSelectedOption('');
    } catch (err) {
      setError('Error al votar: ' + err.message);
    }
  };

  const getResults = (poll) => {
    const results = {};
    (poll.options || []).forEach(opt => results[opt] = 0);
    Object.values(poll.votes || {}).forEach(v => { if (results[v.option] !== undefined) results[v.option]++; });
    return results;
  };

  const isExpired = (poll) => {
    if (!poll.expiresAt) return false;
    const expDate = poll.expiresAt?.toDate ? poll.expiresAt.toDate() : new Date(poll.expiresAt);
    return dayjs(expDate).isBefore(dayjs());
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Encuestas</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {polls.length === 0 ? (
        <Card><CardContent><Typography color="text.secondary" align="center">Sin encuestas disponibles</Typography></CardContent></Card>
      ) : polls.map((poll) => {
        const results = getResults(poll);
        const totalVotes = Object.keys(poll.votes || {}).length;
        const hasVoted = poll.votes?.[currentUser?.uid];
        const expired = isExpired(poll);
        return (
          <Card key={poll.id} sx={{ mb: 2, opacity: expired ? 0.7 : 1 }}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Typography variant="h6" fontWeight={700}>{poll.question}</Typography>
                {!hasVoted && !expired && <Button size="small" startIcon={<HowToVote />} onClick={() => { setVotingPoll(poll); setSelectedOption(''); }}>Votar</Button>}
                {expired && <Typography variant="caption" color="text.secondary">Cerrada</Typography>}
              </Box>
              <Typography variant="caption" color="text.secondary">{totalVotes} votos</Typography>
              <Box sx={{ mt: 2 }}>
                {Object.entries(results).map(([option, count]) => (
                  <Box key={option} sx={{ mb: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="body2">{option}</Typography>
                      <Typography variant="body2" fontWeight={700}>{totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0}%</Typography>
                    </Box>
                    <LinearProgress variant="determinate" value={totalVotes > 0 ? (count / totalVotes) * 100 : 0} sx={{ height: 8, borderRadius: 4, bgcolor: 'grey.200', '& .MuiLinearProgress-bar': { borderRadius: 4 } }} />
                  </Box>
                ))}
              </Box>
              {votingPoll?.id === poll.id && (
                <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                  <RadioGroup value={selectedOption} onChange={(e) => setSelectedOption(e.target.value)}>
                    {(poll.options || []).map((opt) => <FormControlLabel key={opt} value={opt} control={<Radio />} label={opt} />)}
                  </RadioGroup>
                  <Button variant="contained" size="small" onClick={() => handleVote(poll.id)} disabled={!selectedOption}>Confirmar voto</Button>
                </Box>
              )}
            </CardContent>
          </Card>
        );
      })}
    </Box>
  );
}
