import React, { useState, useRef } from 'react';
import {
  Box, Typography, IconButton, LinearProgress, Avatar, Alert
} from '@mui/material';
import { motion, AnimatePresence } from 'framer-motion';
import { CloudUpload, Close, Image as ImageIcon, CameraAlt } from '@mui/icons-material';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../../config/firebase';

export default function FileUpload({
  onUpload,
  currentUrl = null,
  folder = 'uploads',
  accept = 'image/*',
  maxSize = 5 * 1024 * 1024, // 5MB
  label = 'Subir archivo',
  compact = false,
  disabled = false,
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [preview, setPreview] = useState(currentUrl);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');

    // Validate size
    if (file.size > maxSize) {
      setError(`El archivo excede ${Math.round(maxSize / 1024 / 1024)}MB`);
      return;
    }

    // Validate type
    if (accept && !file.type.match(accept.replace('*', '.*'))) {
      setError('Tipo de archivo no permitido');
      return;
    }

    // Preview
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (ev) => setPreview(ev.target.result);
      reader.readAsDataURL(file);
    }

    // Upload
    setUploading(true);
    setProgress(0);

    try {
      const fileName = `${folder}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
      const storageRef = ref(storage, fileName);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          setProgress(pct);
        },
        (err) => {
          console.error('Upload error:', err);
          setError('Error al subir archivo');
          setUploading(false);
        },
        async () => {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          setUploading(false);
          setPreview(url);
          onUpload?.(url, file.name);
        }
      );
    } catch (err) {
      setError('Error al subir archivo');
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setPreview(null);
    setProgress(0);
    onUpload?.(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  if (compact) {
    return (
      <Box>
        <input
          ref={fileRef}
          type="file"
          accept={accept}
          onChange={handleFile}
          hidden
          id={`file-upload-${folder}`}
        />
        {preview ? (
          <Box sx={{ position: 'relative', display: 'inline-block' }}>
            <Avatar
              src={preview}
              variant="rounded"
              sx={{ width: 80, height: 80, borderRadius: 2 }}
            />
            <IconButton
              size="small"
              onClick={handleRemove}
              disabled={uploading || disabled}
              sx={{
                position: 'absolute',
                top: -6,
                right: -6,
                bgcolor: 'error.main',
                color: 'white',
                width: 22,
                height: 22,
                '&:hover': { bgcolor: 'error.dark' },
              }}
            >
              <Close sx={{ fontSize: 14 }} />
            </IconButton>
          </Box>
        ) : (
          <label htmlFor={`file-upload-${folder}`}>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Box
                component="span"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 80,
                  height: 80,
                  borderRadius: 2,
                  border: '2px dashed',
                  borderColor: 'divider',
                  cursor: disabled ? 'default' : 'pointer',
                  color: 'text.secondary',
                  transition: 'all 0.2s',
                  '&:hover': disabled ? {} : {
                    borderColor: 'primary.main',
                    color: 'primary.main',
                    bgcolor: 'rgba(79, 70, 229, 0.04)',
                  },
                }}
              >
                <CameraAlt sx={{ fontSize: 28 }} />
              </Box>
            </motion.div>
          </label>
        )}
        {uploading && (
          <Box sx={{ mt: 1, width: 80 }}>
            <LinearProgress variant="determinate" value={progress} sx={{ height: 4, borderRadius: 2 }} />
            <Typography variant="caption" color="text.secondary">{progress}%</Typography>
          </Box>
        )}
        {error && <Alert severity="error" sx={{ mt: 1, fontSize: '0.75rem' }}>{error}</Alert>}
      </Box>
    );
  }

  return (
    <Box>
      <input
        ref={fileRef}
        type="file"
        accept={accept}
        onChange={handleFile}
        hidden
        id={`file-upload-${folder}`}
      />

      <AnimatePresence mode="wait">
        {preview ? (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
          >
            <Box sx={{ position: 'relative' }}>
              <Box
                component="img"
                src={preview}
                alt="Preview"
                sx={{
                  width: '100%',
                  maxHeight: 200,
                  objectFit: 'cover',
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              />
              <IconButton
                size="small"
                onClick={handleRemove}
                disabled={uploading || disabled}
                sx={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  bgcolor: 'rgba(0,0,0,0.6)',
                  color: 'white',
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' },
                }}
              >
                <Close fontSize="small" />
              </IconButton>
            </Box>
          </motion.div>
        ) : (
          <motion.div
            key="upload"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <label htmlFor={`file-upload-${folder}`}>
              <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}>
                <Box
                  component="span"
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1,
                    p: 3,
                    border: '2px dashed',
                    borderColor: 'divider',
                    borderRadius: 2,
                    cursor: disabled ? 'default' : 'pointer',
                    color: 'text.secondary',
                    transition: 'all 0.2s',
                    '&:hover': disabled ? {} : {
                      borderColor: 'primary.main',
                      color: 'primary.main',
                      bgcolor: 'rgba(79, 70, 229, 0.04)',
                    },
                  }}
                >
                  <CloudUpload sx={{ fontSize: 36 }} />
                  <Typography variant="body2" fontWeight={500}>{label}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    JPG, PNG, GIF — Max {Math.round(maxSize / 1024 / 1024)}MB
                  </Typography>
                </Box>
              </motion.div>
            </label>
          </motion.div>
        )}
      </AnimatePresence>

      {uploading && (
        <Box sx={{ mt: 1.5 }}>
          <LinearProgress
            variant="determinate"
            value={progress}
            sx={{ height: 6, borderRadius: 3 }}
          />
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
            Subiendo... {progress}%
          </Typography>
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>
      )}
    </Box>
  );
}
