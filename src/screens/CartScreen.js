import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
  Dimensions,
  SafeAreaView,
  StatusBar,
  RefreshControl,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useCart } from '../context/CartContext';

const { width } = Dimensions.get('window');

const CartScreen = ({ navigation }) => {
  const {
    cartItems,
    totalItems,
    totalAmount,
    loading,
    error,
    updateCartItem,
    removeFromCart,
    clearCart,
    fetchCartItems,
    clearError
  } = useCart();

  const [refreshing, setRefreshing] = useState(false);
  const [updatingItems, setUpdatingItems] = useState({});
  const [removingItems, setRemovingItems] = useState({});

  // Animation values for item removal
  const [animatedValues] = useState({});

  useEffect(() => {
    // Clear any errors when component mounts
    if (error) {
      clearError();
    }
  }, []);

  // Initialize animated values for each item
  useEffect(() => {
    cartItems.forEach(item => {
      if (!animatedValues[item.id]) {
        animatedValues[item.id] = new Animated.Value(1);
      }
    });
  }, [cartItems]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchCartItems();
    } catch (error) {
      console.error('Error refreshing cart:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const handleUpdateQuantity = async (itemId, newQuantity) => {
    if (newQuantity < 1) return;

    setUpdatingItems(prev => ({ ...prev, [itemId]: true }));
    
    try {
      const result = await updateCartItem(itemId, newQuantity);
      if (!result.success) {
        Alert.alert('Error', result.message || 'Failed to update item quantity');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update item quantity');
    } finally {
      setUpdatingItems(prev => ({ ...prev, [itemId]: false }));
    }
  };

  const handleRemoveItem = (itemId, itemTitle) => {
    Alert.alert(
      'Remove Item',
      `Are you sure you want to remove "${itemTitle}" from your cart?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => performRemoveItem(itemId)
        }
      ]
    );
  };

  const performRemoveItem = async (itemId) => {
    setRemovingItems(prev => ({ ...prev, [itemId]: true }));
    
    // Animate item removal
    if (animatedValues[itemId]) {
      Animated.timing(animatedValues[itemId], {
        toValue: 0,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }

    try {
      const result = await removeFromCart(itemId);
      if (!result.success) {
        Alert.alert('Error', result.message || 'Failed to remove item');
        // Reset animation if removal failed
        if (animatedValues[itemId]) {
          Animated.timing(animatedValues[itemId], {
            toValue: 1,
            duration: 300,
            useNativeDriver: false,
          }).start();
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to remove item');
      // Reset animation if removal failed
      if (animatedValues[itemId]) {
        Animated.timing(animatedValues[itemId], {
          toValue: 1,
          duration: 300,
          useNativeDriver: false,
        }).start();
      }
    } finally {
      setRemovingItems(prev => ({ ...prev, [itemId]: false }));
    }
  };


  // Update the calculateTotal function to show the total properly
const calculateTotal = () => {
  const subtotal = calculateSubtotal();
  const tax = subtotal * 0.1; // 10% tax
  return subtotal + tax;
};

// Also update the price summary section to show tax
const renderPriceSummary = () => (
  <View style={styles.priceSection}>
    <View style={styles.priceRow}>
      <Text style={styles.priceLabel}>Subtotal</Text>
      <Text style={styles.priceValue}>Rs. {calculateSubtotal().toFixed(2)}</Text>
    </View>
    
    <View style={styles.priceRow}>
      <Text style={styles.priceLabel}>Tax (10%)</Text>
      <Text style={styles.priceValue}>Rs. {(calculateSubtotal() * 0.1).toFixed(2)}</Text>
    </View>
    
    <View style={styles.totalRow}>
      <Text style={styles.totalLabel}>Total</Text>
      <Text style={styles.totalValue}>Rs. {calculateTotal().toFixed(2)}</Text>
    </View>
  </View>
);

  const handleClearCart = () => {
    Alert.alert(
      'Clear Cart',
      'Are you sure you want to remove all items from your cart?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await clearCart();
              if (result.success) {
                Alert.alert('Success', 'Cart cleared successfully');
              } else {
                Alert.alert('Error', result.message || 'Failed to clear cart');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to clear cart');
            }
          }
        }
      ]
    );
  };

  const handleCheckout = () => {
  if (cartItems.length === 0) {
    Alert.alert('Empty Cart', 'Please add some items to your cart before checking out.');
    return;
  }

  Alert.alert(
    'Checkout',
    `Proceed to checkout with ${totalItems} items for $${totalAmount.toFixed(2)}?`,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Proceed',
        onPress: () => {
          // Navigate to checkout screen with cart data
          try {
            navigation.navigate('CheckoutScreen', {
              items: cartItems.map(item => ({
                id: item.id,
                name: item.title,
                description: item.category || 'Product',
                category: item.category || 'General',
                price: parseFloat(item.price),
                quantity: item.quantity,
                image: item.image_url ? "🛍️" : "📦" // Use emoji since CheckoutScreen expects emoji
              })),
              subtotal: totalAmount,
              sendAsGift: false // You can add gift option logic later
            });
          } catch (error) {
            navigation.navigate('Checkout', {
              items: cartItems.map(item => ({
                id: item.id,
                name: item.title,
                description: item.category || 'Product',
                category: item.category || 'General',
                price: parseFloat(item.price),
                quantity: item.quantity,
                image: item.image_url ? "🛍️" : "📦"
              })),
              subtotal: totalAmount,
              sendAsGift: false
            });
          }
        }
      }
    ]
  );
};

  const renderCartItem = (item) => {
    const isUpdating = updatingItems[item.id];
    const isRemoving = removingItems[item.id];
    const animatedValue = animatedValues[item.id] || new Animated.Value(1);

    return (
      <Animated.View
        key={item.id}
        style={[
          styles.cartItem,
          {
            opacity: animatedValue,
            transform: [
              {
                scaleY: animatedValue.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 1],
                }),
              },
            ],
          },
        ]}
      >
        <View style={styles.itemImageContainer}>
          <Image
            source={{ 
              uri: item.image_url || 'https://via.placeholder.com/80x80/E5E7EB/9CA3AF?text=No+Image'
            }}
            style={styles.itemImage}
            resizeMode="cover"
          />
        </View>

        <View style={styles.itemDetails}>
          <Text style={styles.itemTitle} numberOfLines={2}>
            {item.title}
          </Text>
          
          <Text style={styles.itemPrice}>
            ${parseFloat(item.price).toFixed(2)} each
          </Text>

          <View style={styles.itemActions}>
            <View style={styles.quantityControls}>
              <TouchableOpacity
                style={[
                  styles.quantityButton,
                  (item.quantity <= 1 || isUpdating) && styles.quantityButtonDisabled
                ]}
                onPress={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                disabled={item.quantity <= 1 || isUpdating}
              >
                <Icon 
                  name="remove" 
                  size={18} 
                  color={item.quantity <= 1 || isUpdating ? "#D1D5DB" : "#374151"} 
                />
              </TouchableOpacity>

              <View style={styles.quantityDisplay}>
                {isUpdating ? (
                  <ActivityIndicator size="small" color="#2563EB" />
                ) : (
                  <Text style={styles.quantityText}>{item.quantity}</Text>
                )}
              </View>

              <TouchableOpacity
                style={[
                  styles.quantityButton,
                  isUpdating && styles.quantityButtonDisabled
                ]}
                onPress={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                disabled={isUpdating}
              >
                <Icon 
                  name="add" 
                  size={18} 
                  color={isUpdating ? "#D1D5DB" : "#374151"} 
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.removeButton, isRemoving && styles.removeButtonDisabled]}
              onPress={() => handleRemoveItem(item.id, item.title)}
              disabled={isRemoving}
            >
              {isRemoving ? (
                <ActivityIndicator size="small" color="#DC2626" />
              ) : (
                <Icon name="delete" size={20} color="#DC2626" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.itemTotal}>
          <Text style={styles.itemTotalPrice}>
            ${(item.quantity * parseFloat(item.price)).toFixed(2)}
          </Text>
        </View>
      </Animated.View>
    );
  };

  const renderEmptyCart = () => (
    <View style={styles.emptyCartContainer}>
      <Icon name="shopping-cart" size={80} color="#D1D5DB" />
      <Text style={styles.emptyCartTitle}>Your cart is empty</Text>
      <Text style={styles.emptyCartMessage}>
        Add some products to your cart and they will appear here
      </Text>
      <TouchableOpacity
        style={styles.continueShoppingButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.continueShoppingText}>Continue Shopping</Text>
      </TouchableOpacity>
    </View>
  );

  const renderError = () => (
    <View style={styles.errorContainer}>
      <Icon name="error" size={64} color="#DC2626" />
      <Text style={styles.errorTitle}>Something went wrong</Text>
      <Text style={styles.errorMessage}>{error}</Text>
      <TouchableOpacity
        style={styles.retryButton}
        onPress={onRefresh}
      >
        <Text style={styles.retryButtonText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>Shopping Cart</Text>
        
        {cartItems.length > 0 && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={handleClearCart}
          >
            <Text style={styles.clearButtonText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Content */}
      {loading && cartItems.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loadingText}>Loading your cart...</Text>
        </View>
      ) : error ? (
        renderError()
      ) : cartItems.length === 0 ? (
        renderEmptyCart()
      ) : (
        <>
          {/* Cart Items List */}
          <ScrollView
            style={styles.cartItemsList}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#2563EB']}
              />
            }
          >
            <View style={styles.cartItemsHeader}>
              <Text style={styles.itemCount}>
                {totalItems} {totalItems === 1 ? 'item' : 'items'} in your cart
              </Text>
            </View>

            {cartItems.map(renderCartItem)}

            {/* Spacer for bottom section */}
            <View style={styles.bottomSpacer} />
          </ScrollView>

          {/* Cart Summary */}
          <View style={styles.cartSummary}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal ({totalItems} items):</Text>
              <Text style={styles.summaryValue}>${totalAmount.toFixed(2)}</Text>
            </View>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Shipping:</Text>
              <Text style={styles.summaryValue}>Free</Text>
            </View>
            
            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total:</Text>
              <Text style={styles.totalValue}>${totalAmount.toFixed(2)}</Text>
            </View>

            <TouchableOpacity
              style={styles.checkoutButton}
              onPress={handleCheckout}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Icon name="shopping-cart" size={20} color="#FFFFFF" style={styles.checkoutIcon} />
                  <Text style={styles.checkoutButtonText}>
                    Proceed to Checkout
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 16,
  },
  clearButton: {
    padding: 8,
  },
  clearButtonText: {
    fontSize: 16,
    color: '#DC2626',
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#DC2626',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyCartContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyCartTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
    marginTop: 24,
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyCartMessage: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  continueShoppingButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  continueShoppingText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  cartItemsList: {
    flex: 1,
  },
  cartItemsHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  itemCount: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  cartItem: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  itemImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
  },
  itemImage: {
    width: '100%',
    height: '100%',
  },
  itemDetails: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'space-between',
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
    lineHeight: 22,
  },
  itemPrice: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 2,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonDisabled: {
    backgroundColor: '#F9FAFB',
  },
  quantityDisplay: {
    minWidth: 40,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  removeButton: {
    padding: 8,
    borderRadius: 8,
  },
  removeButtonDisabled: {
    opacity: 0.5,
  },
  itemTotal: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginLeft: 16,
  },
  itemTotalPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: '#059669',
  },
  cartSummary: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 16,
    color: '#6B7280',
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 12,
    marginTop: 8,
    marginBottom: 20,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#059669',
  },
  checkoutButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkoutIcon: {
    marginRight: 8,
  },
  checkoutButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  bottomSpacer: {
    height: 20,
  },
});

export default CartScreen;