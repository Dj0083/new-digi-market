import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// API Configuration
const API_BASE_URL = 'http://192.168.43.219:5000/api';

// Cart Context
const CartContext = createContext();

// Cart Actions
const CART_ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  SET_CART_ITEMS: 'SET_CART_ITEMS',
  ADD_ITEM: 'ADD_ITEM',
  UPDATE_ITEM: 'UPDATE_ITEM',
  REMOVE_ITEM: 'REMOVE_ITEM',
  CLEAR_CART: 'CLEAR_CART',
  SET_ERROR: 'SET_ERROR',
  SET_ITEM_COUNT: 'SET_ITEM_COUNT'
};

// Initial State
const initialState = {
  items: [],
  totalItems: 0,
  totalAmount: 0,
  loading: false,
  error: null,
  isInitialized: false
};

// Cart Reducer
const cartReducer = (state, action) => {
  switch (action.type) {
    case CART_ACTIONS.SET_LOADING:
      return { ...state, loading: action.payload };
    
    case CART_ACTIONS.SET_CART_ITEMS:
      const items = action.payload.items || [];
      const totalAmount = items.reduce((sum, item) => sum + (item.quantity * parseFloat(item.price)), 0);
      const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
      
      return {
        ...state,
        items,
        totalAmount,
        totalItems,
        loading: false,
        error: null,
        isInitialized: true
      };
    
    case CART_ACTIONS.ADD_ITEM:
      const newItem = action.payload;
      const existingItemIndex = state.items.findIndex(item => item.product_id === newItem.product_id);
      
      let updatedItems;
      if (existingItemIndex >= 0) {
        updatedItems = [...state.items];
        updatedItems[existingItemIndex] = {
          ...updatedItems[existingItemIndex],
          quantity: updatedItems[existingItemIndex].quantity + newItem.quantity
        };
      } else {
        updatedItems = [...state.items, newItem];
      }
      
      const newTotalAmount = updatedItems.reduce((sum, item) => sum + (item.quantity * parseFloat(item.price)), 0);
      const newTotalItems = updatedItems.reduce((sum, item) => sum + item.quantity, 0);
      
      return {
        ...state,
        items: updatedItems,
        totalAmount: newTotalAmount,
        totalItems: newTotalItems,
        loading: false
      };
    
    case CART_ACTIONS.UPDATE_ITEM:
      const { itemId, quantity } = action.payload;
      const updateItems = state.items.map(item => 
        item.id === itemId ? { ...item, quantity } : item
      );
      
      const updateTotalAmount = updateItems.reduce((sum, item) => sum + (item.quantity * parseFloat(item.price)), 0);
      const updateTotalItems = updateItems.reduce((sum, item) => sum + item.quantity, 0);
      
      return {
        ...state,
        items: updateItems,
        totalAmount: updateTotalAmount,
        totalItems: updateTotalItems
      };
    
    case CART_ACTIONS.REMOVE_ITEM:
      const filteredItems = state.items.filter(item => item.id !== action.payload);
      const removeTotalAmount = filteredItems.reduce((sum, item) => sum + (item.quantity * parseFloat(item.price)), 0);
      const removeTotalItems = filteredItems.reduce((sum, item) => sum + item.quantity, 0);
      
      return {
        ...state,
        items: filteredItems,
        totalAmount: removeTotalAmount,
        totalItems: removeTotalItems
      };
    
    case CART_ACTIONS.CLEAR_CART:
      return {
        ...state,
        items: [],
        totalAmount: 0,
        totalItems: 0
      };
    
    case CART_ACTIONS.SET_ERROR:
      return { ...state, error: action.payload, loading: false };
    
    case CART_ACTIONS.SET_ITEM_COUNT:
      return { ...state, totalItems: action.payload };
    
    default:
      return state;
  }
};

// Cart Provider Component
export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, initialState);

  // Get session ID (you might want to generate this differently)
  const getSessionId = async () => {
    try {
      let sessionId = await AsyncStorage.getItem('cart_session_id');
      if (!sessionId) {
        sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await AsyncStorage.setItem('cart_session_id', sessionId);
      }
      return sessionId;
    } catch (error) {
      console.error('Error getting session ID:', error);
      return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
  };

  // Initialize cart on app start
  const initializeCart = async () => {
    try {
      dispatch({ type: CART_ACTIONS.SET_LOADING, payload: true });
      await fetchCartItems();
    } catch (error) {
      console.error('Error initializing cart:', error);
      dispatch({ type: CART_ACTIONS.SET_ERROR, payload: 'Failed to initialize cart' });
    }
  };

  // Fetch cart items from server
  const fetchCartItems = async () => {
    try {
      const sessionId = await getSessionId();
      
      const response = await fetch(`${API_BASE_URL}/cart`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-ID': sessionId, // Custom header for session
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        dispatch({
          type: CART_ACTIONS.SET_CART_ITEMS,
          payload: {
            items: data.cart_items || [],
            totalAmount: parseFloat(data.total_amount || 0),
            totalItems: parseInt(data.item_count || 0)
          }
        });
      } else {
        throw new Error(data.message || 'Failed to fetch cart items');
      }
    } catch (error) {
      console.error('Error fetching cart items:', error);
      dispatch({ type: CART_ACTIONS.SET_ERROR, payload: error.message });
    }
  };

  // Add item to cart
  const addToCart = async (product, quantity = 1) => {
    try {
      dispatch({ type: CART_ACTIONS.SET_LOADING, payload: true });
      
      const sessionId = await getSessionId();
      
      const cartItem = {
        product_id: product.id,
        quantity: quantity,
        price: parseFloat(product.price)
      };

      const response = await fetch(`${API_BASE_URL}/cart/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-ID': sessionId,
        },
        body: JSON.stringify(cartItem)
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Create optimistic update
        const newCartItem = {
          id: Date.now(), // Temporary ID
          product_id: product.id,
          quantity: quantity,
          price: parseFloat(product.price),
          title: product.title,
          image_url: product.image,
          stock_quantity: product.stock_quantity
        };
        
        dispatch({ type: CART_ACTIONS.ADD_ITEM, payload: newCartItem });
        
        // Fetch updated cart to sync with server
        await fetchCartItems();
        
        return { success: true, message: data.message };
      } else {
        throw new Error(data.message || 'Failed to add item to cart');
      }
    } catch (error) {
      dispatch({ type: CART_ACTIONS.SET_ERROR, payload: error.message });
      return { success: false, message: error.message };
    }
  };

  // Update cart item quantity
  const updateCartItem = async (itemId, quantity) => {
    try {
      const sessionId = await getSessionId();
      
      const response = await fetch(`${API_BASE_URL}/cart/update/${itemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-ID': sessionId,
        },
        body: JSON.stringify({ quantity })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        dispatch({ type: CART_ACTIONS.UPDATE_ITEM, payload: { itemId, quantity } });
        return { success: true };
      } else {
        throw new Error(data.message || 'Failed to update cart item');
      }
    } catch (error) {
      dispatch({ type: CART_ACTIONS.SET_ERROR, payload: error.message });
      return { success: false, message: error.message };
    }
  };

  // Remove item from cart
  const removeFromCart = async (itemId) => {
    try {
      const sessionId = await getSessionId();
      
      const response = await fetch(`${API_BASE_URL}/cart/remove/${itemId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-ID': sessionId,
        }
      });

      const data = await response.json();

      if (response.ok && data.success) {
        dispatch({ type: CART_ACTIONS.REMOVE_ITEM, payload: itemId });
        return { success: true };
      } else {
        throw new Error(data.message || 'Failed to remove item from cart');
      }
    } catch (error) {
      dispatch({ type: CART_ACTIONS.SET_ERROR, payload: error.message });
      return { success: false, message: error.message };
    }
  };

  // Clear entire cart
  const clearCart = async () => {
    try {
      const sessionId = await getSessionId();
      
      const response = await fetch(`${API_BASE_URL}/cart/clear`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-ID': sessionId,
        }
      });

      const data = await response.json();

      if (response.ok && data.success) {
        dispatch({ type: CART_ACTIONS.CLEAR_CART });
        return { success: true };
      } else {
        throw new Error(data.message || 'Failed to clear cart');
      }
    } catch (error) {
      dispatch({ type: CART_ACTIONS.SET_ERROR, payload: error.message });
      return { success: false, message: error.message };
    }
  };

  // Get cart item count
  const getCartItemCount = () => {
    return state.totalItems;
  };

  // Check if product is in cart
  const isInCart = (productId) => {
    return state.items.some(item => item.product_id === productId);
  };

  // Get product quantity in cart
  const getProductQuantityInCart = (productId) => {
    const item = state.items.find(item => item.product_id === productId);
    return item ? item.quantity : 0;
  };

  // Initialize cart when provider mounts
  useEffect(() => {
    initializeCart();
  }, []);

  const value = {
    // State
    cartItems: state.items,
    totalItems: state.totalItems,
    totalAmount: state.totalAmount,
    loading: state.loading,
    error: state.error,
    isInitialized: state.isInitialized,
    
    // Actions
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    fetchCartItems,
    getCartItemCount,
    isInCart,
    getProductQuantityInCart,
    
    // Clear error
    clearError: () => dispatch({ type: CART_ACTIONS.SET_ERROR, payload: null })
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};

// Custom hook to use cart context
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export default CartContext;