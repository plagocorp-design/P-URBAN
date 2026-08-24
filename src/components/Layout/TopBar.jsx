import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar, Toolbar, Typography, IconButton, Avatar, Menu, MenuItem,
  Badge, Box, Divider, ListItemIcon, Tooltip, Chip
} from '@mui/material';
import { motion } from 'framer-motion';
import {
  Menu as MenuIcon, Notifications as NotificationsIcon,
  Person as PersonIcon, Logout as LogoutIcon,
  Settings as SettingsIcon, ChevronLeft as ChevronLeftIcon,
  DarkMode as DarkModeIcon, LightMode as LightModeIcon
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useThemeMode } from '../../contexts/ThemeContext';

export default function TopBar({ onToggleSidebar, sidebarOpen }) {
  const { currentUser, userProfile, logout } = useAuth();
  const { mode, toggleTheme } = useThemeMode();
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

  const isDark = mode === 'dark';

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 1,
        bgcolor: isDark ? 'rgba(11, 15, 25, 0.85)' : 'rgba(255, 255, 255, 0.85)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: (theme) => `1px solid ${theme.palette.divider}`,
        boxShadow: 'none',
      }}
    >
      <Toolbar sx={{ minHeight: '64px !important' }}>
        <motion.div
          whileTap={{ scale: 0.92 }}
          whileHover={{ scale: 1.05 }}
        >
          <IconButton
            edge="start"
            onClick={onToggleSidebar}
            sx={{
              mr: 2,
              color: 'text.secondary',
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <motion.div
              animate={{ rotate: sidebarOpen ? 0 : 180 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              style={{ display: 'flex' }}
            >
              {sidebarOpen ? <ChevronLeftIcon /> : <MenuIcon />}
            </motion.div>
          </IconButton>
        </motion.div>

        <Box sx={{ flexGrow: 1 }} />

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Chip
            label={userProfile?.role === 'admin' ? 'Administrador' :
                   userProfile?.role === 'superadmin' ? 'Super Admin' :
                   userProfile?.role === 'portero' ? 'Portero' :
                   userProfile?.role === 'instructor' ? 'Instructor' :
                   'Residente'}
            size="small"
            sx={{
              height: 26,
              fontSize: '0.6875rem',
              fontWeight: 600,
              bgcolor: isDark ? 'rgba(129, 140, 248, 0.12)' : 'rgba(79, 70, 229, 0.08)',
              color: isDark ? '#A5B4FC' : '#4F46E5',
              border: 'none',
              display: { xs: 'none', sm: 'flex' },
            }}
          />

          <Tooltip title={isDark ? 'Modo claro' : 'Modo oscuro'}>
            <motion.div whileTap={{ scale: 0.9, rotate: 180 }} transition={{ duration: 0.3 }}>
              <IconButton
                onClick={toggleTheme}
                sx={{
                  color: 'text.secondary',
                  width: 38,
                  height: 38,
                  '&:hover': {
                    bgcolor: isDark ? 'rgba(251, 191, 36, 0.1)' : 'rgba(79, 70, 229, 0.08)',
                    color: isDark ? '#FBBF24' : '#4F46E5',
                  },
                }}
              >
                {isDark ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
              </IconButton>
            </motion.div>
          </Tooltip>

          <Tooltip title="Notificaciones">
            <IconButton
              onClick={(e) => setNotifAnchor(e.currentTarget)}
              sx={{
                color: 'text.secondary',
                width: 38,
                height: 38,
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              <Badge
                badgeContent={0}
                color="error"
                sx={{ '& .MuiBadge-badge': { fontSize: 10, height: 18, minWidth: 18 } }}
              >
                <NotificationsIcon fontSize="small" />
              </Badge>
            </IconButton>
          </Tooltip>

          <Tooltip title="Mi cuenta">
            <IconButton
              onClick={handleMenu}
              sx={{ p: 0.5 }}
            >
              <Avatar
                sx={{
                  width: 36, height: 36,
                  background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  boxShadow: '0 2px 8px rgba(79, 70, 229, 0.25)',
                  transition: 'all 0.2s',
                  '&:hover': {
                    boxShadow: '0 4px 16px rgba(79, 70, 229, 0.35)',
                    transform: 'scale(1.05)',
                  },
                }}
              >
                {getInitials()}
              </Avatar>
            </IconButton>
          </Tooltip>
        </Box>

        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          PaperProps={{
            elevation: 8,
            sx: {
              mt: 1,
              minWidth: 200,
              borderRadius: '12px',
              border: (theme) => `1px solid ${theme.palette.divider}`,
              overflow: 'hidden',
            },
          }}
        >
          <Box sx={{ px: 2, py: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              {userProfile?.name || currentUser?.email}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {currentUser?.email}
            </Typography>
          </Box>
          <Divider />
          <MenuItem
            onClick={() => { handleClose(); navigate(`/${userProfile?.role || 'admin'}/configuracion`); }}
            sx={{ py: 1.2, mx: 0.5, borderRadius: '8px', my: 0.25 }}
          >
            <ListItemIcon><SettingsIcon fontSize="small" /></ListItemIcon>
            Configuración
          </MenuItem>
          <MenuItem
            onClick={handleLogout}
            sx={{
              py: 1.2, mx: 0.5, borderRadius: '8px', my: 0.25,
              color: 'error.main',
              '&:hover': { bgcolor: 'rgba(239, 68, 68, 0.06)' },
            }}
          >
            <ListItemIcon><LogoutIcon fontSize="small" sx={{ color: 'error.main' }} /></ListItemIcon>
            Cerrar sesión
          </MenuItem>
        </Menu>

        <Menu
          anchorEl={notifAnchor}
          open={Boolean(notifAnchor)}
          onClose={() => setNotifAnchor(null)}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          PaperProps={{
            elevation: 8,
            sx: {
              mt: 1,
              minWidth: 280,
              borderRadius: '12px',
              border: (theme) => `1px solid ${theme.palette.divider}`,
            },
          }}
        >
          <Box sx={{ px: 2, py: 1.5 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Notificaciones</Typography>
          </Box>
          <Divider />
          <MenuItem disabled sx={{ py: 3, justifyContent: 'center', color: 'text.secondary' }}>
            Sin notificaciones nuevas
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
