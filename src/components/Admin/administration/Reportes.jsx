import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Button, Grid, TextField, MenuItem,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, CircularProgress
} from '@mui/material';
import { Assessment, Download } from '@mui/icons-material';
import { db } from '../../../config/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { useAuth } from '../../../contexts/AuthContext';
import dayjs from 'dayjs';

const REPORT_TYPES = [
  { value: 'packages', label: 'Paquetería' },
  { value: 'parking', label: 'Parqueadero' },
  { value: 'reservations', label: 'Reservas' },
  { value: 'incidents', label: 'Incidentes' },
  { value: 'maintenance', label: 'Mantenimiento' },
];

export default function Reportes() {
  const { activeComplexId } = useAuth();
  const [reportType, setReportType] = useState('packages');
  const [data, setData] = useState([]);
  const [dateFrom, setDateFrom] = useState(dayjs().subtract(30, 'day').format('YYYY-MM-DD'));
  const [dateTo, setDateTo] = useState(dayjs().format('YYYY-MM-DD'));

  const collectionMap = {
    packages: 'packages', parking: 'parking_entries', reservations: 'reservations',
    incidents: 'incidents', maintenance: 'maintenance_orders'
  };

  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeComplexId) return;
    const q = query(collection(db, collectionMap[reportType]), where('complexId', '==', activeComplexId));
    return onSnapshot(q, (snap) => {
      setData(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
  }, [activeComplexId, reportType]);

  useEffect(() => {
    const from = dayjs(dateFrom).startOf('day');
    const to = dayjs(dateTo).endOf('day');
    const filtered = data.filter(row => {
      const dateField = row.receivedAt || row.entryTime || row.createdAt || (row.date ? new Date(row.date) : null);
      if (!dateField) return true;
      const rowDate = dayjs(dateField.toDate ? dateField.toDate() : dateField);
      return rowDate.isAfter(from) && rowDate.isBefore(to);
    });
    setFilteredData(filtered);
  }, [dateFrom, dateTo, data]);

  const renderTable = () => {
    const tableData = filteredData;
    if (reportType === 'packages') {
      return (
        <Table>
          <TableHead><TableRow><TableCell>Torre/Apto</TableCell><TableCell>Destinatario</TableCell><TableCell>Estado</TableCell><TableCell>Fecha</TableCell></TableRow></TableHead>
          <TableBody>
            {tableData.map((row) => (
              <TableRow key={row.id}><TableCell>{row.tower}-{row.apartment}</TableCell><TableCell>{row.receiverName}</TableCell><TableCell>{row.status}</TableCell><TableCell>{row.receivedAt ? dayjs(row.receivedAt.toDate()).format('DD/MM/YY') : '-'}</TableCell></TableRow>
            ))}
          </TableBody>
        </Table>
      );
    }
    if (reportType === 'parking') {
      return (
        <Table>
          <TableHead><TableRow><TableCell>Placa</TableCell><TableCell>Tipo</TableCell><TableCell>Entrada</TableCell><TableCell>Salida</TableCell></TableRow></TableHead>
          <TableBody>
            {tableData.map((row) => (
              <TableRow key={row.id}><TableCell>{row.plate}</TableCell><TableCell>{row.type}</TableCell><TableCell>{row.entryTime ? dayjs(row.entryTime.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell><TableCell>{row.exitTime ? dayjs(row.exitTime.toDate()).format('DD/MM/YY HH:mm') : '-'}</TableCell></TableRow>
            ))}
          </TableBody>
        </Table>
      );
    }
    if (reportType === 'reservations') {
      return (
        <Table>
          <TableHead><TableRow><TableCell>Zona</TableCell><TableCell>Residente</TableCell><TableCell>Fecha</TableCell><TableCell>Estado</TableCell></TableRow></TableHead>
          <TableBody>
            {tableData.map((row) => (
              <TableRow key={row.id}><TableCell>{row.zoneId}</TableCell><TableCell>{row.userName}</TableCell><TableCell>{row.date}</TableCell><TableCell>{row.status}</TableCell></TableRow>
            ))}
          </TableBody>
        </Table>
      );
    }
    return (
      <Table>
        <TableHead><TableRow><TableCell>Tipo</TableCell><TableCell>Severidad/Área</TableCell><TableCell>Estado</TableCell><TableCell>Fecha</TableCell></TableRow></TableHead>
        <TableBody>
          {tableData.map((row) => (
            <TableRow key={row.id}><TableCell>{row.type || row.title}</TableCell><TableCell>{row.severity || row.area || '-'}</TableCell><TableCell>{row.status}</TableCell><TableCell>{row.createdAt ? dayjs(row.createdAt.toDate()).format('DD/MM/YY') : '-'}</TableCell></TableRow>
          ))}
        </TableBody>
      </Table>
    );
  };

  const handleExport = () => {
    const tableData = filteredData;
    const headers = reportType === 'packages' ? ['Torre', 'Apto', 'Destinatario', 'Estado', 'Fecha'] :
      reportType === 'parking' ? ['Placa', 'Tipo', 'Entrada', 'Salida'] :
      reportType === 'reservations' ? ['Zona', 'Residente', 'Fecha', 'Estado'] : ['Tipo', 'Detalle', 'Estado', 'Fecha'];
    const csv = [headers.join(','), ...tableData.map(row => {
      if (reportType === 'packages') return [row.tower, row.apartment, row.receiverName, row.status, row.receivedAt ? dayjs(row.receivedAt.toDate()).format('DD/MM/YY') : ''].join(',');
      if (reportType === 'parking') return [row.plate, row.type, row.entryTime ? dayjs(row.entryTime.toDate()).format('DD/MM/YY HH:mm') : '', row.exitTime ? dayjs(row.exitTime.toDate()).format('DD/MM/YY HH:mm') : ''].join(',');
      if (reportType === 'reservations') return [row.zoneId, row.userName, row.date, row.status].join(',');
      return [row.type || row.title, row.severity || row.area || '', row.status, row.createdAt ? dayjs(row.createdAt.toDate()).format('DD/MM/YY') : ''].join(',');
    })].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `reporte-${reportType}-${dayjs().format('YYYY-MM-DD')}.csv`; a.click();
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Reportes</Typography>
        <Button variant="contained" startIcon={<Download />} onClick={handleExport} disabled={filteredData.length === 0}>
          Exportar CSV
        </Button>
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField fullWidth select label="Tipo de reporte" value={reportType} onChange={(e) => setReportType(e.target.value)}>
                {REPORT_TYPES.map(r => <MenuItem key={r.value} value={r.value}>{r.label}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={6} md={3}>
              <TextField fullWidth label="Desde" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
            </Grid>
            <Grid item xs={6} md={3}>
              <TextField fullWidth label="Hasta" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} InputLabelProps={{ shrink: true }} />
            </Grid>
            <Grid item xs={12} md={2}>
              <Typography variant="body2" color="text.secondary">{data.length} registros</Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
          {renderTable()}
        </TableContainer>
      )}
    </Box>
  );
}
