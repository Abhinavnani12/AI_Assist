const express = require('express');
const cors = require('cors');
const db = require('./config/db');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const docRoutes = require('./routes/docRoutes');
const ragRoutes = require('./routes/ragRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/documents', docRoutes);
app.use('/api', ragRoutes);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    database: db.dbType,
    aiProvider: process.env.AI_PROVIDER || 'mock',
    geminiKey: process.env.GEMINI_API_KEY ? 'Available' : 'Missing',
    timestamp: new Date()
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    database: db.dbType,
    aiProvider: process.env.AI_PROVIDER || 'mock',
    geminiKey: process.env.GEMINI_API_KEY ? 'Available' : 'Missing',
    timestamp: new Date()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'Internal server error occurred.' });
});

// Start server
async function startServer() {
  try {
    await db.initializeDatabase();

    app.listen(PORT, () => {
      console.log(`==================================================`);
      console.log(` Enterprise Knowledge Assistant Backend Running   `);
      console.log(` Port: http://localhost:${PORT}                   `);
      console.log(` DB Mode: ${db.dbType}                            `);
      console.log(` AI Provider: ${process.env.AI_PROVIDER || 'mock'}`);
      console.log(` Gemini Key: ${process.env.GEMINI_API_KEY ? 'Available' : 'Missing'}`);
      console.log(`==================================================`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();