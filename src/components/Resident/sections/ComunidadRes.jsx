import React, { useState, useEffect } from 'react';
import { Box, Typography, Card, CardContent, Avatar, IconButton, Divider, Alert } from '@mui/material';
import { Favorite, FavoriteBorder } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, arrayUnion, arrayRemove, orderBy } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function ComunidadRes() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'community_posts'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => setPosts(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
  }, [activeComplexId]);

  const handleLike = async (postId, currentLikes) => {
    const liked = currentLikes?.includes(currentUser.uid);
    setError('');
    try {
      await updateDoc(doc(db, 'community_posts', postId), {
        likes: liked ? arrayRemove(currentUser.uid) : arrayUnion(currentUser.uid)
      });
    } catch (err) {
      setError('Error al actualizar like: ' + err.message);
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Comunidad</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {posts.length === 0 ? (
        <Card><CardContent><Typography color="text.secondary" align="center">Sin publicaciones</Typography></CardContent></Card>
      ) : posts.map((post) => (
        <Card key={post.id} sx={{ mb: 2 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
              <Avatar sx={{ bgcolor: 'primary.main', width: 40, height: 40 }}>{(post.authorName || '?')[0]}</Avatar>
              <Box>
                <Typography variant="subtitle2" fontWeight={700}>{post.authorName}</Typography>
                <Typography variant="caption" color="text.secondary">{post.createdAt ? dayjs(post.createdAt.toDate()).format('DD/MM/YY HH:mm') : ''}</Typography>
              </Box>
            </Box>
            {post.title && <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>{post.title}</Typography>}
            <Typography variant="body1" sx={{ mb: 2, whiteSpace: 'pre-wrap' }}>{post.content}</Typography>
            <Divider sx={{ mb: 1 }} />
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <IconButton size="small" onClick={() => handleLike(post.id, post.likes)}>
                {post.likes?.includes(currentUser?.uid) ? <Favorite color="error" /> : <FavoriteBorder />}
              </IconButton>
              <Typography variant="body2">{post.likes?.length || 0} likes</Typography>
            </Box>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}
