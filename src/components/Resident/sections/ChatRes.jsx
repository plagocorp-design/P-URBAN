import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, Card, CardContent, TextField, IconButton, List, ListItem, ListItemAvatar, ListItemText, Avatar, Alert } from '@mui/material';
import { Send, DoneAll } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function ChatRes() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'chat_messages'), where('complexId', '==', activeComplexId), orderBy('createdAt', 'asc'));
    return onSnapshot(q, (snap) => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    });
  }, [activeComplexId]);

  const handleSend = async () => {
    if (!newMessage.trim()) return;
    setError('');
    try {
      await addDoc(collection(db, 'chat_messages'), {
        complexId: activeComplexId, senderId: currentUser.uid, senderName: (userProfile?.name || userProfile?.displayName || ''),
        text: newMessage.trim(), createdAt: serverTimestamp()
      });
      setNewMessage('');
    } catch (err) {
      setError('Error al enviar mensaje: ' + err.message);
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Chat</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Card sx={{ height: 'calc(100vh - 200px)', display: 'flex', flexDirection: 'column' }}>
        <CardContent sx={{ flex: 1, overflow: 'auto', p: 2 }}>
          {messages.map((msg) => {
            const isOwn = msg.senderId === currentUser.uid;
            if (!isOwn && !(msg.readBy || []).includes(currentUser.uid)) {
              updateDoc(doc(db, 'chat_messages', msg.id), { readBy: arrayUnion(currentUser.uid) }).catch(() => {});
            }
            return (
              <Box key={msg.id} sx={{ display: 'flex', justifyContent: isOwn ? 'flex-end' : 'flex-start', mb: 1 }}>
                <Box sx={{ maxWidth: '70%', p: 1.5, borderRadius: 2, bgcolor: isOwn ? 'primary.main' : 'grey.200', color: isOwn ? 'white' : 'text.primary' }}>
                  {!isOwn && <Typography variant="caption" fontWeight={700} display="block">{msg.senderName}</Typography>}
                  <Typography variant="body2">{msg.text}</Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                    <Typography variant="caption" sx={{ opacity: 0.7 }}>
                      {msg.createdAt ? dayjs(msg.createdAt.toDate()).format('HH:mm') : ''}
                    </Typography>
                    {isOwn && <DoneAll sx={{ fontSize: 14, color: (msg.readBy || []).length > 0 ? 'primary.main' : 'grey.500' }} />}
                  </Box>
                </Box>
              </Box>
            );
          })}
          <div ref={messagesEndRef} />
        </CardContent>
        <Box sx={{ p: 2, borderTop: '1px solid #E9ECEF', display: 'flex', gap: 1 }}>
          <TextField fullWidth size="small" placeholder="Escribe un mensaje..." value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} />
          <IconButton color="primary" onClick={handleSend}><Send /></IconButton>
        </Box>
      </Card>
    </Box>
  );
}
