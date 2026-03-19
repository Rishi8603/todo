require('dotenv').config();

const express = require('express');

// Import configurations and middleware
const connectDB = require('./config/database');
const corsMiddleware = require('./middleware/cors');
const taskRoutes = require('./routes/taskRoutes');

// Connect to MongoDB
connectDB();

const app = express();

// Middleware
app.use(express.json());
app.use(corsMiddleware);


// Routes
app.use('/api', taskRoutes);

// Root route
app.get("/", (req, res) => {
  res.send("Backend is running");
});

// Health check — verifies both server AND database are ready
app.get("/health", async (req, res) => {
  try {
    const mongoose = require('mongoose');
    const dbState = mongoose.connection.readyState;
    // readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
    if (dbState !== 1) {
      return res.status(503).json({
        status: "warming_up",
        message: "Database is still connecting...",
        dbState,
        timestamp: new Date().toISOString()
      });
    }
    res.status(200).json({
      status: "ok",
      message: "Server and database are healthy",
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(503).json({
      status: "error",
      message: err.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} `); // added space to trigger nodemon restart
});