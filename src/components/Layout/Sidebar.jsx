import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Drawer, List, ListItemButton, ListItemIcon, ListItemText,
  Collapse, Box, Typography, Divider, Avatar, Tooltip
} from '@mui/material';
import {
  ExpandLess, ExpandMore,
  Home, Inventory2, DirectionsCar, Security, Phone,
  Inventory, Build, Devices,
  People, EventSeat, AccountBalance, Assessment, Groups,
  Forum, Chat, Event, Poll, Store, Description,
  Pets, HelpOutline,
  Settings, History
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useComplex } from '../../contexts/ComplexContext';

const DRAWER_WIDTH = 260;

const menuSections = {
  admin: [
    {
      title: 'Operación',
      items: [
        { label: 'Inicio', icon: <Home />, path: '/admin' },
        { label: 'Paquetería', icon: <Inventory2 />, path: '/admin/paqueteria' },
        { label: 'Acceso y Parqueadero', icon: <DirectionsCar />, path: '/admin/parqueadero' },
        { label: 'Seguridad', icon: <Security />, path: '/admin/seguridad' },
        { label: 'Citofonía', icon: <Phone />, path: '/admin/citofonia' },
        { label: 'Custodia', icon: <Inventory />, path: '/admin/custodia' },
        { label: 'Mantenimiento', icon: <Build />, path: '/admin/mantenimiento' },
        { label: 'IoT', icon: <Devices />, path: '/admin/iot' },
      ]
    },
    {
      title: 'Administración',
      items: [
        { label: 'Usuarios', icon: <People />, path: '/admin/usuarios' },
        { label: 'Reservas', icon: <EventSeat />, path: '/admin/reservas' },
        { label: 'Contabilidad', icon: <AccountBalance />, path: '/admin/contabilidad' },
        { label: 'Reportes', icon: <Assessment />, path: '/admin/reportes' },
        { label: 'Asambleas', icon: <Groups />, path: '/admin/asambleas' },
      ]
    },
    {
      title: 'Comunidad',
      items: [
        { label: 'Comunidad', icon: <Forum />, path: '/admin/comunidad' },
        { label: 'Chat', icon: <Chat />, path: '/admin/chat' },
        { label: 'Eventos', icon: <Event />, path: '/admin/eventos' },
        { label: 'Encuestas', icon: <Poll />, path: '/admin/encuestas' },
        { label: 'Marketplace', icon: <Store />, path: '/admin/marketplace' },
        { label: 'Documentos', icon: <Description />, path: '/admin/documentos' },
        { label: 'Mascotas', icon: <Pets />, path: '/admin/mascotas' },
        { label: 'Objetos Perdidos', icon: <HelpOutline />, path: '/admin/objetos-perdidos' },
      ]
    },
    {
      title: 'Sistema',
      items: [
        { label: 'Configuración', icon: <Settings />, path: '/admin/configuracion' },
        { label: 'Auditoría', icon: <History />, path: '/admin/auditoria' },
      ]
    }
  ],
  resident: [
    {
      title: 'Mi Hogar',
      items: [
        { label: 'Inicio', icon: <Home />, path: '/resident' },
        { label: 'Mis Paquetes', icon: <Inventory2 />, path: '/resident/paquetes' },
        { label: 'Mis Reservas', icon: <EventSeat />, path: '/resident/reservas' },
        { label: 'Mis Mascotas', icon: <Pets />, path: '/resident/mascotas' },
      ]
    },
    {
      title: 'Comunidad',
      items: [
        { label: 'Comunidad', icon: <Forum />, path: '/resident/comunidad' },
        { label: 'Chat', icon: <Chat />, path: '/resident/chat' },
        { label: 'Eventos', icon: <Event />, path: '/resident/eventos' },
        { label: 'Encuestas', icon: <Poll />, path: '/resident/encuestas' },
        { label: 'Marketplace', icon: <Store />, path: '/resident/marketplace' },
        { label: 'Objetos Perdidos', icon: <HelpOutline />, path: '/resident/objetos-perdidos' },
      ]
    }
  ],
  portero: [
    {
      title: 'Operación',
      items: [
        { label: 'Inicio', icon: <Home />, path: '/portero' },
        { label: 'Paquetería', icon: <Inventory2 />, path: '/portero/paqueteria' },
        { label: 'Acceso', icon: <DirectionsCar />, path: '/portero/acceso' },
        { label: 'Citofonía', icon: <Phone />, path: '/portero/citofonia' },
      ]
    }
  ],
  instructor: [
    {
      title: 'Operación',
      items: [
        { label: 'Inicio', icon: <Home />, path: '/instructor' },
        { label: 'Mis Zonas', icon: <EventSeat />, path: '/instructor/zonas' },
        { label: 'Asistencia', icon: <People />, path: '/instructor/asistencia' },
      ]
    }
  ],
  superadmin: [
    {
      title: 'Sistema',
      items: [
        { label: 'Inicio', icon: <Home />, path: '/superadmin' },
        { label: 'Conjuntos', icon: <People />, path: '/superadmin/conjuntos' },
        { label: 'Usuarios Global', icon: <People />, path: '/superadmin/usuarios' },
        { label: 'Métricas', icon: <Assessment />, path: '/superadmin/metricas' },
        { label: 'Configuración', icon: <Settings />, path: '/superadmin/configuracion' },
      ]
    }
  ]
};

function SidebarSection({ section, basePath }) {
  const [open, setOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path) => {
    if (path === basePath) return location.pathname === basePath;
    return location.pathname.startsWith(path);
  };

  return (
    <>
      <ListItemButton onClick={() => setOpen(!open)} sx={{ px: 2, py: 1 }}>
        <ListItemText
          primary={<Typography variant="caption" fontWeight={700} textTransform="uppercase" color="text.secondary">{section.title}</Typography>}
        />
        {open ? <ExpandLess /> : <ExpandMore />}
      </ListItemButton>
      <Collapse in={open} timeout="auto" unmountOnExit>
        <List disablePadding>
          {section.items.map((item) => (
            <ListItemButton
              key={item.path}
              onClick={() => navigate(item.path)}
              selected={isActive(item.path)}
              sx={{
                pl: 3, py: 0.8,
                '&.Mui-selected': { bgcolor: 'primary.main', color: 'white', '&:hover': { bgcolor: 'primary.dark' }, '& .MuiListItemIcon-root': { color: 'white' } },
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
        </List>
      </Collapse>
    </>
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
          transition: 'width 0.3s',
          overflowX: 'hidden',
          boxSizing: 'border-box',
          borderRight: '1px solid #E9ECEF',
        },
      }}
    >
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        {complexData?.logoUrl ? (
          <Avatar src={complexData.logoUrl} sx={{ width: 40, height: 40 }} />
        ) : (
          <Avatar sx={{ width: 40, height: 40, bgcolor: 'primary.main' }}>
            {(complexData?.name || 'PU')[0]}
          </Avatar>
        )}
        <Box sx={{ overflow: 'hidden' }}>
          <Typography variant="subtitle2" noWrap fontWeight={700}>
            {complexData?.name || 'P-Urban'}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap>
            {role.charAt(0).toUpperCase() + role.slice(1)}
          </Typography>
        </Box>
      </Box>
      <Divider />
      <Box sx={{ overflowY: 'auto', flex: 1 }}>
        {sections.map((section) => (
          <SidebarSection key={section.title} section={section} basePath={basePath} />
        ))}
      </Box>
    </Drawer>
  );
}

export { DRAWER_WIDTH };
