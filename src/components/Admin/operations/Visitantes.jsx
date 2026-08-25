import React, { useState, useEffect } from 'react';
import {
  Box, Card, CardContent, Typography, Button, TextField, Dialog,
  DialogTitle, DialogContent, DialogActions, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Paper, Chip,
  IconButton, Alert, Avatar, Tooltip, InputAdornment
} from '@mui/material';
import { motion } from 'framer-motion';
import {
  QrCode as QrIcon, Add, ContentCopy, Share, Delete,
  CheckCircle, Cancel, PersonAdd, Home, AccessTime
} from '@mui/icons-material';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../../../contexts/AuthContext';
import { useComplex } from '../../../contexts/ComplexContext';
import {
  collection, addDoc, onSnapshot, query, orderBy,
  serverTimestamp, deleteDoc, doc, updateDoc, where
} from 'firebase/firestore';
import { db } from '../../../config/firebase';
import AnimatedPage from '../../Common/AnimatedPage';

export default function Visitantes() {
  const { currentUser, userProfile } = useAuth();
  const { complexData } = useComplex();
  const complexId = complexData?.id || userProfile?.complexId;

  const [visitors, setVisitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [openQR, setOpenQR] = useState(false);
  const [selectedVisitor, setSelectedVisitor] = useState(null);
  const [form, setForm] = useState({
    visitorName: '',
    visitorId: '',
    purpose: '',
    apartment: userProfile?.apartment || '',
    expectedArrival: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!complexId) return;
    const q = query(
      collection(db, 'visitors'),
      where('complexId', '==', complexId),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setVisitors(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, () => setLoading(false));
    return unsub;
  }, [complexId]);

  const generateCode = () => {
    return `V-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  };

  const handleCreate = async () => {
    if (!form.visitorName || !form.visitorId) {
      setError('Nombre e identificación del visitante son requeridos');
      return;
    }
    try {
      const code = generateCode();
      const docRef = await addDoc(collection(db, 'visitors'), {
        ...form,
        code,
        complexId,
        residentId: currentUser.uid,
        residentName: userProfile?.name || userProfile?.displayName || '',
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      setSelectedVisitor({ id: docRef.id, ...form, code, status: 'pending' });
      setOpenDialog(false);
      setOpenQR(true);
      setForm({ visitorName: '', visitorId: '', purpose: '', apartment: form.apartment, expectedArrival: '' });
      setSuccess('Código QR generado. Compártelo con tu visitante.');
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError('Error al crear visitante');
    }
  };

  const handleMarkEntry = async (id) => {
    try {
      await updateDoc(doc(db, 'visitors', id), {
        status: 'entered',
        entryTime: serverTimestamp(),
      });
    } catch (err) {
      setError('Error al registrar entrada');
    }
  };

  const handleMarkExit = async (id) => {
    try {
      await updateDoc(doc(db, 'visitors', id), {
        status: 'exited',
        exitTime: serverTimestamp(),
      });
    } catch (err) {
      setError('Error al registrar salida');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('¿Eliminar este registro de visitante?')) return;
    try {
      await deleteDoc(doc(db, 'visitors', id));
    } catch (err) {
      setError('Error al eliminar');
    }
  };

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    setSuccess('Código copiado al portapapeles');
    setTimeout(() => setSuccess(''), 3000);
  };

  const shareQR = async () => {
    if (!selectedVisitor) return;
    const shareData = {
      title: 'Código de acceso P-Urban',
      text: `Tu código de acceso es: ${selectedVisitor.code}\nApartamento: ${selectedVisitor.apartment}\nVálido para una sola visita.`,
    };
    if (navigator.share) {
      try { await navigator.share(shareData); } catch {}
    } else {
      copyCode(selectedVisitor.code);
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
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>Visitantes</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Gestiona códigos QR de acceso para tus visitantes
          </Typography>
        </Box>
        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Button
            variant="contained"
            startIcon={<PersonAdd />}
            onClick={() => setOpenDialog(true)}
            sx={{ background: 'linear-gradient(135deg, #4F46E5, #6366F1)' }}
          >
            Nuevo Visitante
          </Button>
        </motion.div>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

      <Card>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Visitante</TableCell>
                <TableCell>Código</TableCell>
                <TableCell>Apartamento</TableCell>
                <TableCell>Propósito</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell align="right">Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {visitors.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <QrIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                    <Typography color="text.secondary">No hay visitantes registrados</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                visitors.map((v) => (
                  <TableRow key={v.id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.light', fontSize: 14 }}>
                          {v.visitorName?.[0] || '?'}
                        </Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight={500}>{v.visitorName}</Typography>
                          <Typography variant="caption" color="text.secondary">{v.visitorId}</Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                          {v.code}
                        </Typography>
                        <Tooltip title="Copiar código">
                          <IconButton size="small" onClick={() => copyCode(v.code)}>
                            <ContentCopy sx={{ fontSize: 14 }} />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                    <TableCell>{v.apartment}</TableCell>
                    <TableCell>{v.purpose || '—'}</TableCell>
                    <TableCell>
                      <Chip
                        label={getStatusLabel(v.status)}
                        color={getStatusColor(v.status)}
                        size="small"
                        icon={v.status === 'entered' ? <CheckCircle /> : v.status === 'exited' ? <Cancel /> : <AccessTime />}
                      />
                    </TableCell>
                    <TableCell align="right">
                      {v.status === 'pending' && (
                        <Tooltip title="Registrar entrada">
                          <IconButton size="small" color="success" onClick={() => handleMarkEntry(v.id)}>
                            <CheckCircle fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {v.status === 'entered' && (
                        <Tooltip title="Registrar salida">
                          <IconButton size="small" color="warning" onClick={() => handleMarkExit(v.id)}>
                            <Cancel fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="Ver QR">
                        <IconButton size="small" onClick={() => { setSelectedVisitor(v); setOpenQR(true); }}>
                          <QrIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Eliminar">
                        <IconButton size="small" color="error" onClick={() => handleDelete(v.id)}>
                          <Delete fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* New Visitor Dialog */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 600 }}>Nuevo Visitante</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, pt: 1 }}>
            <TextField
              label="Nombre del visitante"
              value={form.visitorName}
              onChange={(e) => setForm({ ...form, visitorName: e.target.value })}
              fullWidth
              required
            />
            <TextField
              label="Cédula / Identificación"
              value={form.visitorId}
              onChange={(e) => setForm({ ...form, visitorId: e.target.value })}
              fullWidth
              required
            />
            <TextField
              label="Apartamento"
              value={form.apartment}
              onChange={(e) => setForm({ ...form, apartment: e.target.value })}
              fullWidth
            />
            <TextField
              label="Propósito de la visita"
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              fullWidth
              placeholder="Ej: domicilio, visita familiar, servicio técnico"
            />
            <TextField
              label="Hora esperada de llegada"
              value={form.expectedArrival}
              onChange={(e) => setForm({ ...form, expectedArrival: e.target.value })}
              fullWidth
              type="time"
              InputLabelProps={{ shrink: true }}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button
            variant="contained"
            onClick={handleCreate}
            disabled={!form.visitorName || !form.visitorId}
            sx={{ background: 'linear-gradient(135deg, #4F46E5, #6366F1)' }}
          >
            Generar Código
          </Button>
        </DialogActions>
      </Dialog>

      {/* QR Display Dialog */}
      <Dialog open={openQR} onClose={() => setOpenQR(false)} maxWidth="xs" fullWidth>
        <DialogContent sx={{ textAlign: 'center', py: 4 }}>
          {selectedVisitor && (
            <>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
                Código de Acceso
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                {selectedVisitor.visitorName}
              </Typography>

              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              >
                <Box
                  sx={{
                    display: 'inline-block',
                    p: 3,
                    bgcolor: 'white',
                    borderRadius: 3,
                    boxShadow: '0 4px 24px rgba(0,0,0,0.1)',
                    mb: 2,
                  }}
                >
                  <QRCodeSVG
                    value={selectedVisitor.code || 'P-URBAN'}
                    size={200}
                    level="H"
                    includeMargin={false}
                    fgColor="#0F172A"
                    bgColor="#FFFFFF"
                  />
                </Box>
              </motion.div>

              <Typography
                variant="h5"
                sx={{ fontFamily: 'monospace', fontWeight: 700, letterSpacing: '0.1em', mt: 1, mb: 0.5 }}
              >
                {selectedVisitor.code}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Apartamento: {selectedVisitor.apartment}
              </Typography>

              <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                <Button
                  variant="outlined"
                  startIcon={<ContentCopy />}
                  onClick={() => copyCode(selectedVisitor.code)}
                >
                  Copiar
                </Button>
                <Button
                  variant="contained"
                  startIcon={<Share />}
                  onClick={shareQR}
                  sx={{ background: 'linear-gradient(135deg, #4F46E5, #6366F1)' }}
                >
                  Compartir
                </Button>
              </Box>
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenQR(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </AnimatedPage>
  );
}
