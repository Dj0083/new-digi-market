const express = require('express');
const router = express.Router();
const mysql = require('mysql2/promise');

// THIS MESSAGE SHOULD APPEAR WHEN SERVER STARTS
console.log('🚀 CATEGORIES ROUTES FILE LOADED SUCCESSFULLY!');

// Database connection configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'root',
  database: process.env.DB_NAME || 'digi_market'
};

// Debug: Log database configuration (without password)
console.log('🔧 Database Config:', {
  host: dbConfig.host,
  user: dbConfig.user,
  database: dbConfig.database,
  password: dbConfig.password ? '***HIDDEN***' : 'root'
});

// Get database connection
const getConnection = async () => {
  try {
    console.log('🔌 Attempting to create database connection...');
    const connection = await mysql.createConnection(dbConfig);
    console.log('✅ Database connection created successfully');
    return connection;
  } catch (error) {
    console.error('❌ Database connection error:', {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sqlState: error.sqlState
    });
    throw error;
  }
};

// TEST ROUTE - Simple test to verify routing works
router.get('/test', (req, res) => {
  console.log('🎯 CATEGORIES TEST ROUTE CALLED - ROUTING WORKS!');
  res.json({
    success: true,
    message: 'Categories API is working correctly!',
    endpoint: '/api/categories/test',
    timestamp: new Date().toISOString(),
    server_ip: '192.168.43.219:5000'
  });
});

// DATABASE TEST ROUTE
router.get('/test-db', async (req, res) => {
  console.log('🗄️ CATEGORIES DATABASE TEST CALLED');
  
  try {
    console.log('🔍 Testing database connection...');
    const connection = await getConnection();
    console.log('✅ Connection established');
    
    // Test if table exists
    console.log('🔍 Checking if categories table exists...');
    const [tables] = await connection.execute("SHOW TABLES LIKE 'categories'");
    console.log('📋 Tables found:', tables);
    
    if (tables.length === 0) {
      await connection.end();
      return res.status(500).json({
        success: false,
        message: 'Categories table does not exist',
        error: 'Table "categories" not found in database'
      });
    }
    
    // Count total rows
    console.log('🔍 Counting rows...');
    const [count] = await connection.execute("SELECT COUNT(*) as total FROM categories");
    console.log('📊 Total categories:', count[0].total);
    
    await connection.end();
    
    res.json({
      success: true,
      message: 'Database connection successful',
      data: {
        table_exists: tables.length > 0,
        total_categories: count[0].total
      }
    });
  } catch (error) {
    console.error('❌ Database test error:', error);
    res.status(500).json({
      success: false,
      message: 'Database connection failed',
      error: error.message
    });
  }
});

// GET ALL CATEGORIES - Main endpoint
router.get('/', async (req, res) => {
  console.log('📂 CATEGORIES API CALLED - Getting all categories');
  
  try {
    console.log('🔌 Creating database connection...');
    const connection = await getConnection();
    console.log('✅ Database connection successful');
    
    const query = `
      SELECT 
        id,
        name,
        description,
        image_url,
        is_active,
        created_at
      FROM categories
      WHERE is_active = 1
      ORDER BY created_at DESC
    `;

    



    console.log('🔍 Executing query:', query);
    const [rows] = await connection.execute(query);
    console.log('✅ Query executed successfully');
    console.log('📊 Number of categories returned:', rows.length);
    
    await connection.end();
    console.log('✅ Database connection closed');
    
    res.json({
      success: true,
      message: 'Categories retrieved successfully',
      count: rows.length,
      categories: rows
    });
    
  } catch (error) {
    console.error('❌ Get categories error:', {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sqlState: error.sqlState
    });
    
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories',
      error: error.message,
      code: error.code
    });
  }
});

module.exports = router;