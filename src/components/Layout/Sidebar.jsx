import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Drawer, List, ListItemButton, ListItemIcon, ListItemText,
  Collapse, Box, Typography, Divider, Avatar, Tooltip
} from '@mui/material';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ExpandLess, ExpandMore,
  Home, Inventory2, DirectionsCar, Security, Phone,
  Inventory, Build, Devices,
  People, EventSeat, AccountBalance, Assessment, Groups,
  Forum, Chat, Event, Poll, Store, Description,
  Pets, HelpOutline,
  Settings, History, QrCodeScanner
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useComplex } from '../../contexts/ComplexContext';

const DRAWER_WIDTH = 272;

const menuSections = {
  admin: [
    {
      title: 'Operación',
      items: [
        { label: 'Inicio', icon: <Home fontSize="small" />, path: '/admin' },
        { label: 'Paquetería', icon: <Inventory2 fontSize="small" />, path: '/admin/paqueteria' },
        { label: 'Acceso y Parqueadero', icon: <DirectionsCar fontSize="small" />, path: '/admin/parqueadero' },
        { label: 'Seguridad', icon: <Security fontSize="small" />, path: '/admin/seguridad' },
        { label: 'Citofonía', icon: <Phone fontSize="small" />, path: '/admin/citofonia' },
        { label: 'Custodia', icon: <Inventory fontSize="small" />, path: '/admin/custodia' },
        { label: 'Mantenimiento', icon: <Build fontSize="small" />, path: '/admin/mantenimiento' },
        { label: 'IoT', icon: <Devices fontSize="small" />, path: '/admin/iot' },
        { label: 'Visitantes', icon: <QrCodeScanner fontSize="small" />, path: '/admin/visitantes' },
      ]
    },
    {
      title: 'Administración',
      items: [
        { label: 'Usuarios', icon: <People fontSize="small" />, path: '/admin/usuarios' },
        { label: 'Reservas', icon: <EventSeat fontSize="small" />, path: '/admin/reservas' },
        { label: 'Contabilidad', icon: <AccountBalance fontSize="small" />, path: '/admin/contabilidad' },
        { label: 'Reportes', icon: <Assessment fontSize="small" />, path: '/admin/reportes' },
        { label: 'Asambleas', icon: <Groups fontSize="small" />, path: '/admin/asambleas' },
      ]
    },
    {
      title: 'Comunidad',
      items: [
        { label: 'Comunidad', icon: <Forum fontSize="small" />, path: '/admin/comunidad' },
        { label: 'Chat', icon: <Chat fontSize="small" />, path: '/admin/chat' },
        { label: 'Eventos', icon: <Event fontSize="small" />, path: '/admin/eventos' },
        { label: 'Encuestas', icon: <Poll fontSize="small" />, path: '/admin/encuestas' },
        { label: 'Marketplace', icon: <Store fontSize="small" />, path: '/admin/marketplace' },
        { label: 'Documentos', icon: <Description fontSize="small" />, path: '/admin/documentos' },
        { label: 'Mascotas', icon: <Pets fontSize="small" />, path: '/admin/mascotas' },
        { label: 'Objetos Perdidos', icon: <HelpOutline fontSize="small" />, path: '/admin/objetos-perdidos' },
      ]
    },
    {
      title: 'Sistema',
      items: [
        { label: 'Configuración', icon: <Settings fontSize="small" />, path: '/admin/configuracion' },
        { label: 'Auditoría', icon: <History fontSize="small" />, path: '/admin/auditoria' },
      ]
    }
  ],
  resident: [
    {
      title: 'Mi Hogar',
      items: [
        { label: 'Inicio', icon: <Home fontSize="small" />, path: '/resident' },
        { label: 'Mis Paquetes', icon: <Inventory2 fontSize="small" />, path: '/resident/paquetes' },
        { label: 'Mis Reservas', icon: <EventSeat fontSize="small" />, path: '/resident/reservas' },
        { label: 'Mis Mascotas', icon: <Pets fontSize="small" />, path: '/resident/mascotas' },
      ]
    },
    {
      title: 'Comunidad',
      items: [
        { label: 'Comunidad', icon: <Forum fontSize="small" />, path: '/resident/comunidad' },
        { label: 'Chat', icon: <Chat fontSize="small" />, path: '/resident/chat' },
        { label: 'Eventos', icon: <Event fontSize="small" />, path: '/resident/eventos' },
        { label: 'Encuestas', icon: <Poll fontSize="small" />, path: '/resident/encuestas' },
        { label: 'Marketplace', icon: <Store fontSize="small" />, path: '/resident/marketplace' },
        { label: 'Objetos Perdidos', icon: <HelpOutline fontSize="small" />, path: '/resident/objetos-perdidos' },
      ]
    }
  ],
  portero: [
    {
      title: 'Operación',
      items: [
        { label: 'Inicio', icon: <Home fontSize="small" />, path: '/portero' },
        { label: 'Paquetería', icon: <Inventory2 fontSize="small" />, path: '/portero/paqueteria' },
        { label: 'Acceso', icon: <DirectionsCar fontSize="small" />, path: '/portero/acceso' },
        { label: 'Citofonía', icon: <Phone fontSize="small" />, path: '/portero/citofonia' },
        { label: 'Visitantes', icon: <QrCodeScanner fontSize="small" />, path: '/portero/visitantes' },
      ]
    }
  ],
  instructor: [
    {
      title: 'Operación',
      items: [
        { label: 'Inicio', icon: <Home fontSize="small" />, path: '/instructor' },
        { label: 'Mis Zonas', icon: <EventSeat fontSize="small" />, path: '/instructor/zonas' },
        { label: 'Asistencia', icon: <People fontSize="small" />, path: '/instructor/asistencia' },
      ]
    }
  ],
  superadmin: [
    {
      title: 'Sistema',
      items: [
        { label: 'Inicio', icon: <Home fontSize="small" />, path: '/superadmin' },
        { label: 'Conjuntos', icon: <People fontSize="small" />, path: '/superadmin/conjuntos' },
        { label: 'Usuarios Global', icon: <People fontSize="small" />, path: '/superadmin/usuarios' },
        { label: 'Métricas', icon: <Assessment fontSize="small" />, path: '/superadmin/metricas' },
        { label: 'Configuración', icon: <Settings fontSize="small" />, path: '/superadmin/configuracion' },
      ]
    }
  ]
};

function SidebarItem({ item, isActive, onClick }) {
  return (
    <ListItemButton
      onClick={onClick}
      selected={isActive}
      sx={{
        pl: 3.5, py: 0.7,
        mx: 1, my: 0.25,
        borderRadius: '10px',
        position: 'relative',
        overflow: 'hidden',
        '&::before': isActive ? {
          content: '""',
          position: 'absolute',
          left: 0,
          top: '50%',
          transform: 'translateY(-50%)',
          width: 3,
          height: '60%',
          borderRadius: '0 4px 4px 0',
          background: (theme) => theme.palette.mode === 'dark'
            ? 'linear-gradient(180deg, #818CF8, #6366F1)'
            : 'linear-gradient(180deg, #4F46E5, #6366F1)',
        } : {},
        '&.Mui-selected': {
          bgcolor: (theme) => theme.palette.mode === 'dark'
            ? 'rgba(129, 140, 248, 0.12)'
            : 'rgba(79, 70, 229, 0.08)',
          color: (theme) => theme.palette.mode === 'dark' ? '#A5B4FC' : '#4F46E5',
          '&:hover': {
            bgcolor: (theme) => theme.palette.mode === 'dark'
              ? 'rgba(129, 140, 248, 0.18)'
              : 'rgba(79, 70, 229, 0.12)',
          },
          '& .MuiListItemIcon-root': {
            color: (theme) => theme.palette.mode === 'dark' ? '#A5B4FC' : '#4F46E5',
          },
        },
        '&:hover': {
          bgcolor: (theme) => theme.palette.mode === 'dark'
            ? 'rgba(255, 255, 255, 0.04)'
            : 'rgba(0, 0, 0, 0.03)',
        },
        '& .MuiListItemIcon-root': {
          minWidth: 34,
          color: 'text.secondary',
        },
        '& .MuiListItemText-primary': {
          fontSize: '0.8125rem',
          fontWeight: isActive ? 600 : 450,
        },
      }}
    >
      <ListItemIcon sx={{ minWidth: 34 }}>
        {item.icon}
      </ListItemIcon>
      <ListItemText primary={item.label} />
    </ListItemButton>
  );
}

function SidebarSection({ section, basePath }) {
  const [open, setOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path) => {
    if (path === basePath) return location.pathname === basePath;
    return location.pathname.startsWith(path);
  };

  return (
    <Box sx={{ mb: 0.5 }}>
      <ListItemButton
        onClick={() => setOpen(!open)}
        sx={{
          mx: 1, px: 1.5, py: 0.6,
          borderRadius: '10px',
          '&:hover': { bgcolor: 'rgba(0,0,0,0.02)' },
        }}
      >
        <ListItemText
          primary={
            <Typography
              variant="caption"
              sx={{
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'text.secondary',
                fontSize: '0.625rem',
              }}
            >
              {section.title}
            </Typography>
          }
        />
        <motion.div
          animate={{ rotate: open ? 0 : -90 }}
          transition={{ duration: 0.2 }}
          style={{ display: 'flex' }}
        >
          <ExpandLess sx={{ fontSize: 18, color: 'text.secondary' }} />
        </motion.div>
      </ListItemButton>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
            style={{ overflow: 'hidden' }}
          >
            <List disablePadding>
              {section.items.map((item) => (
                <SidebarItem
                  key={item.path}
                  item={item}
                  isActive={isActive(item.path)}
                  onClick={() => navigate(item.path)}
                />
              ))}
            </List>
          </motion.div>
        )}
      </AnimatePresence>
    </Box>
  );
}

export default function Sidebar({ open, width }) {
  const { userProfile } = useAuth();
  const { complexData } = useComplex();
  const role = userProfile?.role || 'admin';
  const sections = menuSections[role] || [];
  const basePath = `/${role}`;

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: open ? width : 0,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: open ? width : 0,
          transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          overflowX: 'hidden',
          boxSizing: 'border-box',
          borderRight: (theme) => `1px solid ${theme.palette.divider}`,
          bgcolor: (theme) => theme.palette.mode === 'dark'
            ? 'rgba(17, 24, 39, 0.95)'
            : 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
        },
      }}
    >
      <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        {complexData?.logoUrl ? (
          <Avatar
            src={complexData.logoUrl}
            sx={{
              width: 40, height: 40,
              boxShadow: '0 2px 12px rgba(79, 70, 229, 0.25)',
            }}
          />
        ) : (
          <Avatar
            sx={{
              width: 40, height: 40,
              background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
              boxShadow: '0 2px 12px rgba(79, 70, 229, 0.3)',
              fontSize: '0.875rem',
              fontWeight: 700,
            }}
          >
            {(complexData?.name || 'PU')[0]}
          </Avatar>
        )}
        <Box sx={{ overflow: 'hidden', flex: 1 }}>
          <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700, fontSize: '0.875rem' }}>
            {complexData?.name || 'P-Urban'}
          </Typography>
          <Typography variant="caption" noWrap sx={{ color: 'text.secondary', fontSize: '0.625rem' }}>
            {role.charAt(0).toUpperCase() + role.slice(1)}
          </Typography>
        </Box>
      </Box>
      <Divider sx={{ mx: 2, opacity: 0.6 }} />
      <Box sx={{ overflowY: 'auto', flex: 1, pt: 1, pb: 2 }}>
        {sections.map((section) => (
          <SidebarSection key={section.title} section={section} basePath={basePath} />
        ))}
      </Box>
    </Drawer>
  );
}

export { DRAWER_WIDTH };
