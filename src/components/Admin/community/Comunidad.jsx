import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, TextField, Grid, Avatar, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions, Divider, Chip, Alert, CircularProgress
} from '@mui/material';
import { Add, Favorite, FavoriteBorder, Comment, Share } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, updateDoc, doc, serverTimestamp, arrayUnion, arrayRemove } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function Comunidad() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [posts, setPosts] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [form, setForm] = useState({ title: '', content: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'community_posts'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId]);

  const handleCreate = async () => {
    if (!form.content) return;
    setError('');
    try {
      await addDoc(collection(db, 'community_posts'), {
        complexId: activeComplexId, ...form,
        authorId: currentUser.uid, authorName: (userProfile?.name || userProfile?.displayName || ''), authorRole: userProfile.role,
        likes: [], comments: [], createdAt: serverTimestamp()
      });
      setForm({ title: '', content: '' });
      setOpenDialog(false);
    } catch (err) {
      setError('Error al crear publicación: ' + err.message);
    }
  };

  const handleLike = async (postId, currentLikes) => {
    const alreadyLiked = currentLikes?.includes(currentUser.uid);
    setError('');
    try {
      await updateDoc(doc(db, 'community_posts', postId), {
        likes: alreadyLiked ? arrayRemove(currentUser.uid) : arrayUnion(currentUser.uid)
      });
    } catch (err) {
      setError('Error al dar like: ' + err.message);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Comunidad</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpenDialog(true)}>
          Nueva Publicación
        </Button>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {posts.length === 0 ? (
        <Card><CardContent><Typography color="text.secondary" align="center">Sin publicaciones aún. Sé el primero en publicar.</Typography></CardContent></Card>
      ) : posts.map((post) => {
        const liked = post.likes?.includes(currentUser?.uid);
        return (
          <Card key={post.id} sx={{ mb: 2 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Avatar sx={{ bgcolor: 'primary.main', width: 40, height: 40 }}>{(post.authorName || '?')[0]}</Avatar>
                <Box>
                  <Typography variant="subtitle2" fontWeight={700}>{post.authorName}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {post.authorRole} · {post.createdAt ? dayjs(post.createdAt.toDate()).format('DD/MM/YY HH:mm') : ''}
                  </Typography>
                </Box>
              </Box>

              {post.title && <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>{post.title}</Typography>}
              <Typography variant="body1" sx={{ mb: 2, whiteSpace: 'pre-wrap' }}>{post.content}</Typography>

              <Divider sx={{ mb: 1 }} />
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                <IconButton size="small" onClick={() => handleLike(post.id, post.likes)}>
                  {liked ? <Favorite color="error" /> : <FavoriteBorder />}
                </IconButton>
                <Typography variant="body2">{post.likes?.length || 0}</Typography>
                <Chip label={`${post.comments?.length || 0} comentarios`} size="small" variant="outlined" />
              </Box>
            </CardContent>
          </Card>
        );
      })}
        </>
      )}

      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Nueva Publicación</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Título (opcional)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} sx={{ mb: 2, mt: 1 }} />
          <TextField fullWidth label="¿Qué quieres compartir?" multiline rows={4} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={handleCreate}>Publicar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
