// GET /api/products/category/:categoryId - Fetch products by category
const express = require('express');
const { getConnection } = require('../config/database');
const router = express.Router();

router.get('/category/:categoryId', async (req, res) => {
  let connection;
  try {
    const { categoryId } = req.params;
    const { page = 1, limit = 20, sortBy = 'title' } = req.query;

    console.log('📂 PRODUCTS BY CATEGORY API CALLED - Category ID:', categoryId);

    // Validate categoryId
    if (!categoryId || isNaN(categoryId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category ID provided'
      });
    }

    // Get connection
    connection = await getConnection();
    console.log('✅ Database connection created successfully');

    // Parse safe integers for pagination
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 20;
    const offset = (pageNum - 1) * limitNum;

    // Build sort clause
    let orderClause = 'ORDER BY ';
    switch (sortBy) {
      case 'price_low':
      case 'price_asc':
        orderClause += 'p.price ASC';
        break;
      case 'price_high':
      case 'price_desc':
        orderClause += 'p.price DESC';
        break;
      case 'created_at':
      case 'newest':
        orderClause += 'p.created_at DESC';
        break;
      case 'title':
      case 'name':
      default:
        orderClause += 'p.title ASC';
        break;
    }

    // ✅ FIX: Use LIMIT ?, ? instead of LIMIT ? OFFSET ?
    const productsQuery = `
      SELECT 
        p.id,
        p.user_id,
        p.category_id,
        p.title,
        p.description,
        p.price,
        p.stock_quantity,
        p.image_url,
        p.status,
        p.created_at,
        c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.category_id = ? 
        AND p.status = 'active'
        AND p.stock_quantity > 0
      ${orderClause}
      LIMIT ${Number(offset)}, ${Number(limitNum)}
    `;

    const countQuery = `
      SELECT COUNT(*) as total
      FROM products p
      WHERE p.category_id = ? 
        AND p.status = 'active'
        AND p.stock_quantity > 0
    `;

    console.log('🔍 Executing products query for category:', categoryId);
    console.log('📊 Query params:', { categoryId, offset, limitNum });

    // ✅ Parameters: [categoryId, offset, limitNum]
    const [productsResult] = await connection.execute(productsQuery, [
      parseInt(categoryId),
       
    ]);

    const [countResult] = await connection.execute(countQuery, [
      parseInt(categoryId),
      
    ]);

    const products = productsResult || [];
    const totalProducts = countResult[0]?.total || 0;

    console.log('📊 Products found:', products.length);
    console.log('📊 Total products in category:', totalProducts);

    const totalPages = Math.ceil(totalProducts / limitNum);

    const formattedProducts = products.map(product => ({
      id: product.id,
      user_id: product.user_id,
      category_id: product.category_id,
      title: product.title,
      description: product.description || 'No description available',
      price: parseFloat(product.price) || 0,
      stock_quantity: product.stock_quantity || 0,
      image_url: product.image_url,
      status: product.status,
      created_at: product.created_at,
      category_name: product.category_name
    }));

    res.json({
      success: true,
      products: formattedProducts,
      category_id: parseInt(categoryId),
      total_count: totalProducts,
      pagination: {
        currentPage: pageNum,
        totalPages,
        totalProducts,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
        limit: limitNum
      },
      message: `Found ${formattedProducts.length} products in this category`
    });

  } catch (error) {
    console.error('❌ Error fetching products by category:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products',
      error: error.message
    });
  } finally {
    if (connection) {
      connection.release();
      console.log('✅ Database connection closed');
    }
  }
});
module.exports = router;
