import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar, Toolbar, Typography, IconButton, Avatar, Menu, MenuItem,
  Badge, Box, Divider, ListItemIcon, Tooltip
} from '@mui/material';
import {
  Menu as MenuIcon, Notifications as NotificationsIcon,
  Person as PersonIcon, Logout as LogoutIcon,
  Settings as SettingsIcon, ChevronLeft as ChevronLeftIcon
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';

export default function TopBar({ onToggleSidebar, sidebarOpen }) {
  const { currentUser, userProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [notifAnchor, setNotifAnchor] = useState(null);

  const handleMenu = (e) => setAnchorEl(e.currentTarget);
  const handleClose = () => setAnchorEl(null);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getInitials = () => {
    if (!userProfile?.name) return '?';
    return userProfile.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
      <Toolbar>
        <IconButton edge="start" onClick={onToggleSidebar} sx={{ mr: 2 }}>
          {sidebarOpen ? <ChevronLeftIcon /> : <MenuIcon />}
        </IconButton>

        <Typography variant="h6" noWrap sx={{ flexGrow: 1, color: 'text.primary' }}>
          P-Urban
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Tooltip title="Notificaciones">
            <IconButton onClick={(e) => setNotifAnchor(e.currentTarget)}>
              <Badge badgeContent={0} color="error">
                <NotificationsIcon />
              </Badge>
            </IconButton>
          </Tooltip>

          <Tooltip title="Mi cuenta">
            <IconButton onClick={handleMenu}>
              <Avatar sx={{ width: 36, height: 36, bgcolor: 'primary.main', fontSize: 14 }}>
                {getInitials()}
              </Avatar>
            </IconButton>
          </Tooltip>
        </Box>

        <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleClose}>
          <MenuItem disabled>
            <ListItemIcon><PersonIcon fontSize="small" /></ListItemIcon>
            {userProfile?.name || currentUser?.email}
          </MenuItem>
          <Divider />
          <MenuItem onClick={() => { handleClose(); navigate(`/${userProfile?.role || 'admin'}/configuracion`); }}>
            <ListItemIcon><SettingsIcon fontSize="small" /></ListItemIcon>
            Configuración
          </MenuItem>
          <MenuItem onClick={handleLogout}>
            <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
            Cerrar sesión
          </MenuItem>
        </Menu>

        <Menu anchorEl={notifAnchor} open={Boolean(notifAnchor)} onClose={() => setNotifAnchor(null)}>
          <MenuItem disabled sx={{ minWidth: 250 }}>Sin notificaciones nuevas</MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
