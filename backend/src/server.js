const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const credentialRoutes = require('./routes/credentials');
const verificationRoutes = require('./routes/verification');

const app = express();

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Database connection
const connectDB = require('./config/database');
connectDB();

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/credentials', credentialRoutes);
app.use('/api/verify', verificationRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'PixelGenesis API is running',
    service: 'Verification Layer',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// SDK endpoint
app.get('/api/sdk', (req, res) => {
  res.json({
    name: 'PixelGenesis Verification SDK',
    version: '1.0.0',
    endpoints: {
      baseURL: process.env.API_URL || 'http://localhost:5000',
      authentication: '/api/auth',
      credentials: '/api/credentials',
      verification: '/api/verify'
    },
    documentation: 'https://docs.pixelgenesis.io'
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('🚨 Error:', err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 PixelGenesis Backend running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔐 Verification API: http://localhost:${PORT}/api/verify`);
  console.log(`📚 SDK info: http://localhost:${PORT}/api/sdk`);
});