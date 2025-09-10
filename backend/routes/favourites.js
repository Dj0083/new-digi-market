// routes/favorites.js - Favorites/Wishlist API routes
const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// GET /api/favorites - Get user's favorite products
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [favorites] = await pool.execute(`
      SELECT p.*, u.name as seller_name, c.name as category_name, f.created_at as favorited_at
      FROM favorites f
      JOIN products p ON f.product_id = p.id
      LEFT JOIN users u ON p.user_id = u.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE f.user_id = ? AND p.status = 'active'
      ORDER BY f.created_at DESC
    `, [req.user.id]);

    res.json({
      success: true,
      data: { favorites }
    });

  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching favorites'
    });
  }
});

// POST /api/favorites/:productId - Add product to favorites
router.post('/:productId', authenticateToken, async (req, res) => {
  try {
    const { productId } = req.params;

    // Check if product exists
    const [products] = await pool.execute(
      'SELECT id, user_id FROM products WHERE id = ?',
      [productId]
    );

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Users can't favorite their own products
    if (products[0].user_id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot favorite your own products'
      });
    }

    // Check if already favorited
    const [existing] = await pool.execute(
      'SELECT id FROM favorites WHERE user_id = ? AND product_id = ?',
      [req.user.id, productId]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Product already in favorites'
      });
    }

    // Add to favorites
    await pool.execute(
      'INSERT INTO favorites (user_id, product_id) VALUES (?, ?)',
      [req.user.id, productId]
    );

    res.status(201).json({
      success: true,
      message: 'Product added to favorites'
    });

  } catch (error) {
    console.error('Add favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding to favorites'
    });
  }
});

// DELETE /api/favorites/:productId - Remove product from favorites
router.delete('/:productId', authenticateToken, async (req, res) => {
  try {
    const { productId } = req.params;

    const [result] = await pool.execute(
      'DELETE FROM favorites WHERE user_id = ? AND product_id = ?',
      [req.user.id, productId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found in favorites'
      });
    }

    res.json({
      success: true,
      message: 'Product removed from favorites'
    });

  } catch (error) {
    console.error('Remove favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'Error removing from favorites'
    });
  }
});

// GET /api/favorites/check/:productId - Check if product is favorited
router.get('/check/:productId', authenticateToken, async (req, res) => {
  try {
    const { productId } = req.params;

    const [favorites] = await pool.execute(
      'SELECT id FROM favorites WHERE user_id = ? AND product_id = ?',
      [req.user.id, productId]
    );

    res.json({
      success: true,
      data: { is_favorited: favorites.length > 0 }
    });

  } catch (error) {
    console.error('Check favorite error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking favorite status'
    });
  }
});

module.exports = router;