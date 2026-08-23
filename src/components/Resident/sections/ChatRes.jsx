import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, Card, CardContent, TextField, IconButton, List, ListItem, ListItemAvatar, ListItemText, Avatar } from '@mui/material';
import { Send } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function ChatRes() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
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
    await addDoc(collection(db, 'chat_messages'), {
      complexId: activeComplexId, senderId: currentUser.uid, senderName: (userProfile?.name || userProfile?.displayName || ''),
      text: newMessage.trim(), createdAt: serverTimestamp()
    });
    setNewMessage('');
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Chat</Typography>
      <Card sx={{ height: 'calc(100vh - 200px)', display: 'flex', flexDirection: 'column' }}>
        <CardContent sx={{ flex: 1, overflow: 'auto', p: 2 }}>
          {messages.map((msg) => (
            <Box key={msg.id} sx={{ display: 'flex', justifyContent: msg.senderId === currentUser.uid ? 'flex-end' : 'flex-start', mb: 1 }}>
              <Box sx={{ maxWidth: '70%', p: 1.5, borderRadius: 2, bgcolor: msg.senderId === currentUser.uid ? 'primary.main' : 'grey.200', color: msg.senderId === currentUser.uid ? 'white' : 'text.primary' }}>
                {msg.senderId !== currentUser.uid && <Typography variant="caption" fontWeight={700} display="block">{msg.senderName}</Typography>}
                <Typography variant="body2">{msg.text}</Typography>
                <Typography variant="caption" sx={{ opacity: 0.7, display: 'block', textAlign: 'right' }}>{msg.createdAt ? dayjs(msg.createdAt.toDate()).format('HH:mm') : ''}</Typography>
              </Box>
            </Box>
          ))}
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
