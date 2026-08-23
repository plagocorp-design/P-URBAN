import React, { useState, useEffect } from 'react';
import { Box, Typography, Card, CardContent, Grid, Avatar, Chip } from '@mui/material';
import { Phone } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';

export default function MarketplaceRes() {
  const { activeComplexId } = useAuth();
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'marketplace_items'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => setItems(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [activeComplexId]);

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Marketplace</Typography>
      <Grid container spacing={2}>
        {items.length === 0 ? (
          <Grid item xs={12}><Card><CardContent><Typography color="text.secondary" align="center">Sin artículos publicados</Typography></CardContent></Card></Grid>
        ) : items.map((item) => (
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
