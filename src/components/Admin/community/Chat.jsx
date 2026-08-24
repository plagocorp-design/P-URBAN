import React, { useState, useEffect, useRef } from 'react';
import {
  Box, Typography, Card, CardContent, TextField, IconButton, List, ListItem,
  ListItemAvatar, ListItemText, Avatar, Divider, Badge, CircularProgress
} from '@mui/material';
import { Send, DoneAll } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

export default function Chat() {
  const { activeComplexId, userProfile, currentUser } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [selectedChat, setSelectedChat] = useState(null);
  const [contacts, setContacts] = useState([]);
  const messagesEndRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const loadedRef = useRef(new Set());

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, 'users'), where('complexId', '==', activeComplexId), where('role', '==', 'resident'));
    return onSnapshot(q, (snap) => {
      setContacts(snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(c => c.id !== currentUser?.uid));
      loadedRef.current.add('contacts');
      if (loadedRef.current.size >= 2) setLoading(false);
    });
  }, [activeComplexId, currentUser?.uid]);

  useEffect(() => {
    if (!selectedChat || !activeComplexId) return;
    const chatId = [currentUser.uid, selectedChat.id].sort().join('_');
    const q = query(collection(db, 'chat_messages'), where('chatId', '==', chatId), orderBy('createdAt', 'asc'));
    return onSnapshot(q, (snap) => {
      setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      loadedRef.current.add('messages');
      if (loadedRef.current.size >= 2) setLoading(false);
    });
  }, [selectedChat, activeComplexId, currentUser?.uid]);

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedChat) return;
    const chatId = [currentUser.uid, selectedChat.id].sort().join('_');
    await addDoc(collection(db, 'chat_messages'), {
      chatId, senderId: currentUser.uid, senderName: (userProfile?.name || userProfile?.displayName || ''),
      text: newMessage.trim(), createdAt: serverTimestamp()
    });
    setNewMessage('');
  };

  return (
    <Box sx={{ display: 'flex', height: 'calc(100vh - 120px)' }}>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Card sx={{ width: 280, mr: 2, overflow: 'auto' }}>
        <CardContent sx={{ p: 1 }}>
          <Typography variant="h6" fontWeight={700} sx={{ p: 1 }}>Chats</Typography>
          <List dense>
            {contacts.map((contact) => (
              <ListItem key={contact.id} button onClick={() => setSelectedChat(contact)}
                selected={selectedChat?.id === contact.id}
                sx={{ borderRadius: 2, mb: 0.5 }}>
                <ListItemAvatar>
                  <Avatar sx={{ bgcolor: 'primary.main', width: 36, height: 36, fontSize: 14 }}>
                    {(contact.name || '?')[0]}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText primary={contact.name} secondary={contact.apartment ? `Apt ${contact.apartment}` : ''} />
              </ListItem>
            ))}
            {contacts.length === 0 && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>Sin contactos</Typography>}
          </List>
        </CardContent>
      </Card>

      <Card sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {selectedChat ? (
          <>
            <Box sx={{ p: 2, borderBottom: '1px solid #E9ECEF', display: 'flex', alignItems: 'center', gap: 1 }}>
              <Avatar sx={{ bgcolor: 'primary.main', width: 36, height: 36, fontSize: 14 }}>
                {(selectedChat.name || '?')[0]}
              </Avatar>
              <Typography variant="subtitle1" fontWeight={700}>{selectedChat.name}</Typography>
            </Box>

            <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
              {messages.map((msg) => {
                const isOwn = msg.senderId === currentUser.uid;
                if (!isOwn && !(msg.readBy || []).includes(currentUser.uid)) {
                  updateDoc(doc(db, 'chat_messages', msg.id), { readBy: arrayUnion(currentUser.uid) }).catch(() => {});
                }
                return (
                  <Box key={msg.id} sx={{ display: 'flex', justifyContent: isOwn ? 'flex-end' : 'flex-start', mb: 1 }}>
                    <Box sx={{
                      maxWidth: '70%', p: 1.5, borderRadius: 2,
                      bgcolor: isOwn ? 'primary.main' : 'grey.200',
                      color: isOwn ? 'white' : 'text.primary'
                    }}>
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
            </Box>

            <Box sx={{ p: 2, borderTop: '1px solid #E9ECEF', display: 'flex', gap: 1 }}>
              <TextField fullWidth size="small" placeholder="Escribe un mensaje..." value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()} />
              <IconButton color="primary" onClick={handleSend}><Send /></IconButton>
            </Box>
          </>
        ) : (
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Typography color="text.secondary">Selecciona un chat para comenzar</Typography>
          </Box>
        )}
      </Card>
        </>
      )}
    </Box>
  );
}
