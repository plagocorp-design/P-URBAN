import React, { useState, useEffect, useMemo } from 'react';
import { Box, Typography, Card, CardContent, Grid, Avatar, Chip, TextField, InputAdornment } from '@mui/material';
import { Phone, Search } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';

export default function MarketplaceRes() {
  const { activeComplexId } = useAuth();
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'marketplace_items'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => setItems(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [activeComplexId]);

  const categories = useMemo(() => {
    const cats = [...new Set(items.map(i => i.category).filter(Boolean))];
    return cats;
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter(item => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (search) {
        const s = search.toLowerCase();
        return (
          (item.title || '').toLowerCase().includes(s) ||
          (item.description || '').toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [items, search, categoryFilter]);

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Marketplace</Typography>
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <TextField
            fullWidth size="small" placeholder="Buscar artículos..."
            value={search} onChange={(e) => setSearch(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }}
            sx={{ mb: 2 }}
          />
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Chip label="Todos" color={categoryFilter === 'all' ? 'primary' : 'default'} onClick={() => setCategoryFilter('all')} />
            {categories.map(cat => (
              <Chip key={cat} label={cat} color={categoryFilter === cat ? 'primary' : 'default'} onClick={() => setCategoryFilter(cat)} />
            ))}
          </Box>
        </CardContent>
      </Card>
      <Grid container spacing={2}>
        {filtered.length === 0 ? (
          <Grid item xs={12}><Card><CardContent><Typography color="text.secondary" align="center">{items.length === 0 ? 'Sin artículos publicados' : 'Sin resultados para la búsqueda'}</Typography></CardContent></Card></Grid>
        ) : filtered.map((item) => (
          <Grid item xs={12} sm={6} md={4} key={item.id}>
            <Card sx={{ height: '100%' }}>
              {item.imageUrl && (
                <Box sx={{ height: 160, backgroundImage: `url(${item.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center', bgcolor: 'grey.200' }} />
              )}
              <CardContent>
                <Typography variant="h6" fontWeight={700}>{item.title}</Typography>
                <Chip label={item.category} size="small" sx={{ mb: 1 }} />
                <Typography variant="body2" color="text.secondary">{item.description}</Typography>
                <Typography variant="h5" fontWeight={700} color="primary" sx={{ mt: 1 }}>${(item.price || 0).toLocaleString()}</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
                  <Avatar sx={{ width: 24, height: 24, fontSize: 10, bgcolor: 'secondary.main' }}>{(item.sellerName || '?')[0]}</Avatar>
                  <Typography variant="caption">{item.sellerName}</Typography>
                </Box>
                {item.contact && <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}><Phone fontSize="small" color="action" /><Typography variant="caption">{item.contact}</Typography></Box>}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
