import { createTheme } from '@mui/material/styles';

const shared = {
  typography: {
    fontFamily: '"League Spartan", "Inter", "Roboto", sans-serif',
    h1: { fontSize: 'clamp(2rem, 4vw, 2.75rem)', fontWeight: 700, lineHeight: 1.15, letterSpacing: '-0.02em' },
    h2: { fontSize: 'clamp(1.75rem, 3vw, 2.25rem)', fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.015em' },
    h3: { fontSize: 'clamp(1.5rem, 2.5vw, 1.875rem)', fontWeight: 600, lineHeight: 1.25, letterSpacing: '-0.01em' },
    h4: { fontSize: 'clamp(1.25rem, 2vw, 1.5rem)', fontWeight: 600, lineHeight: 1.3 },
    h5: { fontSize: '1.125rem', fontWeight: 600, lineHeight: 1.4 },
    h6: { fontSize: '0.9375rem', fontWeight: 600, lineHeight: 1.5 },
    body1: { fontSize: '0.9375rem', lineHeight: 1.65, letterSpacing: '0.005em' },
    body2: { fontSize: '0.8125rem', lineHeight: 1.6, letterSpacing: '0.01em' },
    caption: { fontSize: '0.6875rem', lineHeight: 1.5, letterSpacing: '0.04em', fontWeight: 600 },
    button: { fontSize: '0.875rem', fontWeight: 600, textTransform: 'none', letterSpacing: '0.01em' },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          padding: '10px 22px',
          minHeight: 44,
          fontWeight: 600,
          boxShadow: 'none',
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': { transform: 'translateY(-1px)', boxShadow: '0 4px 20px rgba(0,0,0,0.12)' },
          '&:active': { transform: 'translateY(0)' },
        },
        containedPrimary: {
          background: 'linear-gradient(135deg, var(--primary-main) 0%, var(--primary-dark) 100%)',
          '&:hover': { background: 'linear-gradient(135deg, var(--primary-light) 0%, var(--primary-main) 100%)' },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 16,
          border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'}`,
          boxShadow: theme.palette.mode === 'dark'
            ? '0 4px 24px rgba(0,0,0,0.3), 0 1px 2px rgba(0,0,0,0.2)'
            : '0 1px 3px rgba(0,0,0,0.04), 0 4px 24px rgba(0,0,0,0.06)',
          transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            boxShadow: theme.palette.mode === 'dark'
              ? '0 8px 32px rgba(0,0,0,0.4), 0 2px 4px rgba(0,0,0,0.3)'
              : '0 4px 12px rgba(0,0,0,0.08), 0 8px 32px rgba(0,0,0,0.08)',
            transform: 'translateY(-2px)',
          },
        }),
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 10,
            fontSize: '0.9375rem',
            minHeight: 46,
            transition: 'all 0.2s',
            '& fieldset': { borderColor: 'rgba(0,0,0,0.08)' },
            '&:hover fieldset': { borderColor: 'rgba(0,0,0,0.15)' },
            '&.Mui-focused fieldset': { borderWidth: 2 },
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 500,
          '&:hover': { transform: 'scale(1.02)' },
          transition: 'all 0.15s',
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          margin: '2px 8px',
          padding: '10px 12px',
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        },
      },
    },
    MuiAvatar: {
      styleOverrides: {
        root: {
          fontWeight: 600,
          fontSize: '0.875rem',
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          borderRadius: 8,
          fontSize: '0.75rem',
          fontWeight: 500,
          padding: '6px 12px',
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 12, fontWeight: 500 },
      },
    },
  },
};

export const lightTheme = createTheme({
  ...shared,
  palette: {
    mode: 'light',
    primary: {
      main: '#4F46E5',
      light: '#818CF8',
      dark: '#3730A3',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#059669',
      light: '#34D399',
      dark: '#047857',
      contrastText: '#ffffff',
    },
    error: {
      main: '#EF4444',
      light: '#FCA5A5',
      dark: '#DC2626',
      contrastText: '#ffffff',
    },
    warning: {
      main: '#F59E0B',
      light: '#FCD34D',
      dark: '#D97706',
    },
    info: {
      main: '#3B82F6',
      light: '#93C5FD',
      dark: '#2563EB',
    },
    background: {
      default: '#F1F5F9',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#0F172A',
      secondary: '#64748B',
    },
    divider: 'rgba(0,0,0,0.06)',
  },
  shadows: [
    'none',
    '0 1px 2px rgba(0,0,0,0.04)',
    '0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)',
    '0 2px 6px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)',
    '0 4px 12px rgba(0,0,0,0.06), 0 2px 4px rgba(0,0,0,0.04)',
    '0 8px 24px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04)',
    '0 12px 32px rgba(0,0,0,0.08), 0 4px 12px rgba(0,0,0,0.04)',
    '0 16px 48px rgba(0,0,0,0.1), 0 4px 16px rgba(0,0,0,0.04)',
    '0 20px 56px rgba(0,0,0,0.12), 0 6px 20px rgba(0,0,0,0.04)',
    ...Array(16).fill('0 24px 64px rgba(0,0,0,0.14), 0 8px 24px rgba(0,0,0,0.04)'),
  ],
});

export const darkTheme = createTheme({
  ...shared,
  palette: {
    mode: 'dark',
    primary: {
      main: '#818CF8',
      light: '#A5B4FC',
      dark: '#6366F1',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#34D399',
      light: '#6EE7B7',
      dark: '#10B981',
      contrastText: '#ffffff',
    },
    error: {
      main: '#F87171',
      light: '#FCA5A5',
      dark: '#EF4444',
      contrastText: '#ffffff',
    },
    warning: {
      main: '#FBBF24',
      light: '#FDE68A',
      dark: '#F59E0B',
    },
    info: {
      main: '#60A5FA',
      light: '#93C5FD',
      dark: '#3B82F6',
    },
    background: {
      default: '#0B0F19',
      paper: '#111827',
    },
    text: {
      primary: '#F1F5F9',
      secondary: '#94A3B8',
    },
    divider: 'rgba(255,255,255,0.06)',
  },
  shadows: [
    'none',
    '0 1px 2px rgba(0,0,0,0.2)',
    '0 1px 3px rgba(0,0,0,0.3), 0 1px 2px rgba(0,0,0,0.2)',
    '0 2px 6px rgba(0,0,0,0.3), 0 1px 3px rgba(0,0,0,0.2)',
    '0 4px 12px rgba(0,0,0,0.3), 0 2px 4px rgba(0,0,0,0.2)',
    '0 8px 24px rgba(0,0,0,0.35), 0 2px 8px rgba(0,0,0,0.2)',
    '0 12px 32px rgba(0,0,0,0.4), 0 4px 12px rgba(0,0,0,0.2)',
    '0 16px 48px rgba(0,0,0,0.45), 0 4px 16px rgba(0,0,0,0.2)',
    '0 20px 56px rgba(0,0,0,0.5), 0 6px 20px rgba(0,0,0,0.2)',
    ...Array(16).fill('0 24px 64px rgba(0,0,0,0.55), 0 8px 24px rgba(0,0,0,0.2)'),
  ],
});

export default lightTheme;
