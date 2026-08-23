import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, TextField, Button, Typography,
  Alert, CircularProgress, MenuItem, Grid
} from '@mui/material';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../config/firebase';
import { doc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';

export default function FirstLogin() {
  const { currentUser, userProfile, getUserProfile, activeComplexId } = useAuth();
  const navigate = useNavigate();

  const [towers, setTowers] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [name, setName] = useState(userProfile?.name || userProfile?.displayName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [tower, setTower] = useState(userProfile?.tower || '');
  const [apartment, setApartment] = useState(userProfile?.apartment || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activeComplexId) return;
    const loadConfig = async () => {
      const q = query(collection(db, 'complexes'), where('__name__', '==', activeComplexId));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const data = snap.docs[0].data();
        setTowers(data.towers || ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
        setApartments(data.apartments || Array.from({ length: 20 }, (_, i) => String(i + 1)));
      } else {
        setTowers(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
        setApartments(Array.from({ length: 20 }, (_, i) => String(i + 1)));
      }
    };
    loadConfig();
  }, [activeComplexId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (userProfile?.role === 'resident' && (!tower || !apartment)) {
      setError('Torre y apartamento son obligatorios para residentes');
      return;
    }

    setLoading(true);
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        name, phone, tower, apartment,
        isProfileComplete: true,
      });
      await getUserProfile(currentUser.uid);
      navigate('/');
    } catch (err) {
      setError('Error al guardar: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'background.default', p: 2 }}>
      <Card sx={{ maxWidth: 500, width: '100%', p: 2 }}>
        <CardContent>
          <Typography variant="h5" fontWeight={700} sx={{ mb: 1 }}>
            Bienvenido a P-Urban
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Completa tu perfil para continuar
          </Typography>

          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <form onSubmit={handleSubmit}>
            <TextField fullWidth label="Nombre completo" value={name} onChange={(e) => setName(e.target.value)} required sx={{ mb: 2 }} />
            <TextField fullWidth label="Teléfono" value={phone} onChange={(e) => setPhone(e.target.value)} sx={{ mb: 2 }} />

            {userProfile?.role === 'resident' && (
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={6}>
                  <TextField fullWidth select label="Torre" value={tower} onChange={(e) => setTower(e.target.value)} required>
                    {towers.map(t => <MenuItem key={t} value={t}>Torre {t}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={6}>
                  <TextField fullWidth select label="Apartamento" value={apartment} onChange={(e) => setApartment(e.target.value)} required>
                    {apartments.map(a => <MenuItem key={a} value={a}>{a}</MenuItem>)}
                  </TextField>
                </Grid>
              </Grid>
            )}

            <Button fullWidth variant="contained" type="submit" size="large" disabled={loading}>
              {loading ? <CircularProgress size={24} /> : 'Guardar y Continuar'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
}
