const express = require('express');
const router = express.Router();

// In-memory cart storage (replace with database in production)
const cartStorage = new Map(); // sessionId -> cartItems

// Helper function to get session ID
const getSessionId = (req) => {
  return req.headers['x-session-id'] || 'default-session';
};

// Helper function to get cart for session
const getCart = (sessionId) => {
  if (!cartStorage.has(sessionId)) {
    cartStorage.set(sessionId, []);
  }
  return cartStorage.get(sessionId);
};

// GET /api/cart - Get cart items
router.get('/', (req, res) => {
  try {
    const sessionId = getSessionId(req);
    const cartItems = getCart(sessionId);
    
    const totalAmount = cartItems.reduce((sum, item) => sum + (item.quantity * parseFloat(item.price)), 0);
    const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    
    res.json({
      success: true,
      cart_items: cartItems,
      total_amount: totalAmount.toFixed(2),
      item_count: itemCount
    });
  } catch (error) {
    console.error('Error fetching cart:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch cart items'
    });
  }
});

// POST /api/cart/add - Add item to cart
router.post('/add', (req, res) => {
  try {
    const sessionId = getSessionId(req);
    const { product_id, quantity, price } = req.body;
    
    // Validation
    if (!product_id || !quantity || !price) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: product_id, quantity, price'
      });
    }

    if (quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be greater than 0'
      });
    }

    const cartItems = getCart(sessionId);
    
    // Check if item already exists in cart
    const existingItemIndex = cartItems.findIndex(item => item.product_id === product_id);
    
    if (existingItemIndex >= 0) {
      // Update existing item
      cartItems[existingItemIndex].quantity += parseInt(quantity);
    } else {
      // Add new item
      const newItem = {
        id: Date.now() + Math.random(), // Generate unique ID
        product_id: parseInt(product_id),
        quantity: parseInt(quantity),
        price: parseFloat(price),
        added_at: new Date().toISOString()
      };
      cartItems.push(newItem);
    }
    
    // Update cart in storage
    cartStorage.set(sessionId, cartItems);
    
    res.json({
      success: true,
      message: 'Item added to cart successfully',
      cart_item_count: cartItems.reduce((sum, item) => sum + item.quantity, 0)
    });
    
  } catch (error) {
    console.error('Error adding to cart:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add item to cart'
    });
  }
});

// PUT /api/cart/update/:id - Update cart item quantity
router.put('/update/:id', (req, res) => {
  try {
    const sessionId = getSessionId(req);
    const itemId = req.params.id;
    const { quantity } = req.body;
    
    if (!quantity || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid quantity is required'
      });
    }
    
    const cartItems = getCart(sessionId);
    const itemIndex = cartItems.findIndex(item => item.id.toString() === itemId.toString());
    
    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found'
      });
    }
    
    cartItems[itemIndex].quantity = parseInt(quantity);
    cartStorage.set(sessionId, cartItems);
    
    res.json({
      success: true,
      message: 'Cart item updated successfully'
    });
    
  } catch (error) {
    console.error('Error updating cart item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update cart item'
    });
  }
});

// DELETE /api/cart/remove/:id - Remove item from cart
router.delete('/remove/:id', (req, res) => {
  try {
    const sessionId = getSessionId(req);
    const itemId = req.params.id;
    
    const cartItems = getCart(sessionId);
    const filteredItems = cartItems.filter(item => item.id.toString() !== itemId.toString());
    
    if (filteredItems.length === cartItems.length) {
      return res.status(404).json({
        success: false,
        message: 'Cart item not found'
      });
    }
    
    cartStorage.set(sessionId, filteredItems);
    
    res.json({
      success: true,
      message: 'Item removed from cart successfully'
    });
    
  } catch (error) {
    console.error('Error removing cart item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove cart item'
    });
  }
});

// DELETE /api/cart/clear - Clear entire cart
router.delete('/clear', (req, res) => {
  try {
    const sessionId = getSessionId(req);
    cartStorage.set(sessionId, []);
    
    res.json({
      success: true,
      message: 'Cart cleared successfully'
    });
    
  } catch (error) {
    console.error('Error clearing cart:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear cart'
    });
  }
});

// Debug endpoint to see all sessions (remove in production)
router.get('/debug', (req, res) => {
  const allCarts = {};
  for (let [sessionId, items] of cartStorage.entries()) {
    allCarts[sessionId] = items;
  }
  
  res.json({
    success: true,
    total_sessions: cartStorage.size,
    carts: allCarts
  });
});

module.exports = router;