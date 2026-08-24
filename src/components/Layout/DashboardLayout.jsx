import React, { useState } from 'react';
import { Box } from '@mui/material';
import { motion } from 'framer-motion';
import TopBar from './TopBar';
import Sidebar, { DRAWER_WIDTH } from './Sidebar';

export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <TopBar onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} sidebarOpen={sidebarOpen} />
      <Sidebar open={sidebarOpen} width={DRAWER_WIDTH} />
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          mt: '64px',
          ml: sidebarOpen ? { xs: 0, md: `${DRAWER_WIDTH}px` } : 0,
          transition: 'margin 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          minHeight: 'calc(100vh - 64px)',
          overflow: 'auto',
        }}
      >
        <motion.div
          key={sidebarOpen ? 'open' : 'closed'}
          initial={{ opacity: 0.95 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          {children}
        </motion.div>
      </Box>
    </Box>
  );
}
