import React, { useState, useEffect } from 'react';
import {
  Box, Card, CardContent, Typography, Button, TextField, Dialog,
  DialogTitle, DialogContent, DialogActions, Chip, Alert, Avatar,
  IconButton, Tooltip
} from '@mui/material';
import { motion } from 'framer-motion';
import {
  QrCodeScanner as ScanIcon, CheckCircle, Cancel, Search,
  AccessTime, Person, Home
} from '@mui/icons-material';
import { useAuth } from '../../../contexts/AuthContext';
import { useComplex } from '../../../contexts/ComplexContext';
import {
  collection, query, where, orderBy, onSnapshot,
  updateDoc, doc, serverTimestamp, getDocs, limit
} from 'firebase/firestore';
import { db } from '../../../config/firebase';
import AnimatedPage from '../../Common/AnimatedPage';

export default function ScanVisitor() {
  const { currentUser, userProfile } = useAuth();
  const { complexData } = useComplex();
  const complexId = complexData?.id || userProfile?.complexId;

  const [code, setCode] = useState('');
  const [visitor, setVisitor] = useState(null);
  const [recentVisitors, setRecentVisitors] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!complexId) return;
    const q = query(
      collection(db, 'visitors'),
      where('complexId', '==', complexId),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const unsub = onSnapshot(q, (snap) => {
      setRecentVisitors(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, [complexId]);

  const handleLookup = async () => {
    if (!code.trim()) {
      setError('Ingresa un código');
      return;
    }
    setSearching(true);
    setError('');
    setVisitor(null);

    try {
      const q = query(
        collection(db, 'visitors'),
        where('code', '==', code.trim().toUpperCase()),
        where('complexId', '==', complexId),
        limit(1)
      );
      const snap = await getDocs(q);
      if (snap.empty) {
        setError('Código no encontrado. Verifica el código e intenta de nuevo.');
        setSearching(false);
        return;
      }
      const doc = snap.docs[0];
      setVisitor({ id: doc.id, ...doc.data() });
    } catch (err) {
      setError('Error al buscar visitante');
    }
    setSearching(false);
  };

  const handleEntry = async () => {
    if (!visitor) return;
    try {
      await updateDoc(doc(db, 'visitors', visitor.id), {
        status: 'entered',
        entryTime: serverTimestamp(),
        verifiedBy: currentUser.uid,
        verifiedByName: userProfile?.name || 'Portero',
      });
      setSuccess(`Entrada registrada para ${visitor.visitorName}`);
      setVisitor({ ...visitor, status: 'entered' });
      setCode('');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError('Error al registrar entrada');
    }
  };

  const handleExit = async () => {
    if (!visitor) return;
    try {
      await updateDoc(doc(db, 'visitors', visitor.id), {
        status: 'exited',
        exitTime: serverTimestamp(),
        verifiedBy: currentUser.uid,
      });
      setSuccess(`Salida registrada para ${visitor.visitorName}`);
      setVisitor({ ...visitor, status: 'exited' });
      setCode('');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError('Error al registrar salida');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'warning';
      case 'entered': return 'success';
      case 'exited': return 'default';
      default: return 'default';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'pending': return 'Pendiente';
      case 'entered': return 'Dentro';
      case 'exited': return 'Salido';
      default: return status;
    }
  };

  return (
    <AnimatedPage>
      <Box sx={{ mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>Control de Visitantes</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Escanea o ingresa el código del visitante para registrar entrada/salida
        </Typography>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

      <Box sx={{ display: 'flex', gap: 3, mb: 4, flexDirection: { xs: 'column', md: 'row' } }}>
        {/* Code Input */}
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
              Ingresar Código
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField
                fullWidth
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ej: V-M4K2X8-A1B2"
                InputProps={{
                  startAdornment: <ScanIcon sx={{ color: 'text.secondary', mr: 1 }} />,
                  sx: { fontFamily: 'monospace', fontWeight: 600, fontSize: '1.1rem' },
                }}
                onKeyPress={(e) => e.key === 'Enter' && handleLookup()}
              />
              <Button
                variant="contained"
                onClick={handleLookup}
                disabled={searching || !code.trim()}
                sx={{ minWidth: 120, background: 'linear-gradient(135deg, #4F46E5, #6366F1)' }}
              >
                {searching ? 'Buscando...' : 'Buscar'}
              </Button>
            </Box>
          </CardContent>
        </Card>

        {/* Visitor Result */}
        {visitor && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            style={{ flex: 1 }}
          >
            <Card sx={{ border: `2px solid ${visitor.status === 'entered' ? '#059669' : visitor.status === 'exited' ? '#94A3B8' : '#F59E0B'}` }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                  <Avatar sx={{ width: 48, height: 48, bgcolor: 'primary.light' }}>
                    {visitor.visitorName?.[0] || '?'}
                  </Avatar>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="h6" fontWeight={600}>{visitor.visitorName}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {visitor.visitorId} — Apt: {visitor.apartment}
                    </Typography>
                  </Box>
                  <Chip
                    label={getStatusLabel(visitor.status)}
                    color={getStatusColor(visitor.status)}
                    icon={visitor.status === 'entered' ? <CheckCircle /> : <AccessTime />}
                  />
                </Box>

                {visitor.purpose && (
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Propósito: {visitor.purpose}
                  </Typography>
                )}

                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Residente: {visitor.residentName}
                </Typography>

                <Box sx={{ display: 'flex', gap: 1 }}>
                  {visitor.status === 'pending' && (
                    <Button
                      variant="contained"
                      color="success"
                      startIcon={<CheckCircle />}
                      onClick={handleEntry}
                      fullWidth
                    >
                      Registrar Entrada
                    </Button>
                  )}
                  {visitor.status === 'entered' && (
                    <Button
                      variant="contained"
                      color="warning"
                      startIcon={<Cancel />}
                      onClick={handleExit}
                      fullWidth
                    >
                      Registrar Salida
                    </Button>
                  )}
                  {visitor.status === 'exited' && (
                    <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', width: '100%' }}>
                      Esta visita ya fue completada
                    </Typography>
                  )}
                </Box>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </Box>

      {/* Recent Visitors */}
      <Card>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
            Visitas Recientes
          </Typography>
          {recentVisitors.length === 0 ? (
            <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
              No hay visitas registradas hoy
            </Typography>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {recentVisitors.map((v) => (
                <Box
                  key={v.id}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2,
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: 'action.hover',
                    transition: 'all 0.2s',
                    '&:hover': { bgcolor: 'action.selected' },
                  }}
                >
                  <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.light', fontSize: 14 }}>
                    {v.visitorName?.[0] || '?'}
                  </Avatar>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" fontWeight={500}>{v.visitorName}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Apt {v.apartment} — {v.purpose || 'Sin propósito'}
                    </Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                    {v.code}
                  </Typography>
                  <Chip
                    label={getStatusLabel(v.status)}
                    color={getStatusColor(v.status)}
                    size="small"
                  />
                </Box>
              ))}
            </Box>
          )}
        </CardContent>
      </Card>
    </AnimatedPage>
  );
}
