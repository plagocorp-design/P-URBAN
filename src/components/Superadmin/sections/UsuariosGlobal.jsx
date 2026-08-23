import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, Avatar
} from '@mui/material';
import { db } from '../../../config/firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import dayjs from 'dayjs';

export default function UsuariosGlobal() {
  const [users, setUsers] = useState([]);
  const [complexes, setComplexes] = useState({});

  useEffect(() => {
    const unsubUsers = onSnapshot(query(collection(db, 'users'), orderBy('createdAt', 'desc')), (snap) => {
      setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });
    const unsubComplexes = onSnapshot(query(collection(db, 'complexes')), (snap) => {
      const map = {};
      snap.docs.forEach(d => { map[d.id] = d.data().name || d.id; });
      setComplexes(map);
    });
    return () => { unsubUsers(); unsubComplexes(); };
  }, []);

  const roleColor = { admin: 'primary', instructor: 'secondary', portero: 'warning', resident: 'default', superadmin: 'error' };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} sx={{ mb: 3 }}>Usuarios Globales</Typography>
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow><TableCell>Usuario</TableCell><TableCell>Email</TableCell><TableCell>Rol</TableCell><TableCell>Conjunto</TableCell><TableCell>Estado</TableCell><TableCell>Creado</TableCell></TableRow>
          </TableHead>
          <TableBody>
            {users.length === 0 ? (
              <TableRow><TableCell colSpan={6} align="center">Sin usuarios</TableCell></TableRow>
            ) : users.map((user) => (
              <TableRow key={user.id} hover>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Avatar sx={{ width: 32, height: 32, fontSize: 12, bgcolor: 'primary.main' }}>{(user.name || user.email || '?')[0]}</Avatar>
                    <strong>{user.name || 'Sin nombre'}</strong>
                  </Box>
                </TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell><Chip label={user.role} color={roleColor[user.role] || 'default'} size="small" /></TableCell>
                <TableCell>{complexes[user.complexId] || user.complexId || '-'}</TableCell>
                <TableCell><Chip label={user.active !== false ? 'Activo' : 'Inactivo'} color={user.active !== false ? 'success' : 'default'} size="small" /></TableCell>
                <TableCell>{user.createdAt ? dayjs(user.createdAt?.toDate?.() || user.createdAt).format('DD/MM/YY') : '-'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
