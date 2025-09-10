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
  StatusBar
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useCart } from '../context/CartContext'; // Import cart context

const { width, height } = Dimensions.get('window');

const ProductDetailScreen = ({ route, navigation }) => {
  const { productId, product: initialProduct } = route.params;
  
  const [product, setProduct] = useState(initialProduct || null);
  const [loading, setLoading] = useState(!initialProduct);
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [error, setError] = useState(null);

  // Use Cart Context
  const { addToCart, loading: cartLoading, isInCart, getProductQuantityInCart } = useCart();

  // API Configuration
  const API_BASE_URL = 'http://192.168.43.219:5000/api';

  // Fetch product details if not provided
  const fetchProductDetails = async () => {
    if (initialProduct) {
      setProduct(initialProduct);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE_URL}/products/${productId}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      
      if (data.success && data.product) {
        setProduct(data.product);
      } else {
        throw new Error('Product not found');
      }
    } catch (err) {
      setError(`Failed to load product: ${err.message}`);
      console.error('Error fetching product:', err);
    } finally {
      setLoading(false);
    }
  };

  // Add to cart function
  
  const handleAddToCart = async () => {
  console.log('🛒 Add to cart button clicked');
  console.log('Product:', product?.title, 'Quantity:', quantity);
  
  if (!product || cartLoading) {
    console.log('⚠️ Early return - no product or cart loading');
    return;
  }

  if (quantity > product.stock_quantity) {
    console.log('⚠️ Insufficient stock');
    Alert.alert(
      'Insufficient Stock',
      `Only ${product.stock_quantity} items available in stock.`,
      [{ text: 'OK' }]
    );
    return;
  }

  try {
    console.log('📤 Calling addToCart...');
    const result = await addToCart(product, quantity);
    console.log('📥 AddToCart result:', result);
    
    if (result.success) {
      console.log('✅ Successfully added to cart');
      Alert.alert(
        'Added to Cart',
        `${quantity} ${quantity === 1 ? 'item' : 'items'} of "${product.title}" added to your cart.`,
        [
          { text: 'Continue Shopping', style: 'cancel' },
          { 
            text: 'View Cart', 
            onPress: () => {
              console.log('🧭 Navigating to Cart screen');
              navigation.navigate('Cart');
            }
          }
        ]
      );
      setQuantity(1);
    } else {
      console.log('❌ Failed to add to cart:', result.message);
      Alert.alert(
        'Error',
        result.message || 'Failed to add item to cart',
        [{ text: 'OK' }]
      );
    }
  } catch (error) {
    console.error('💥 Error in handleAddToCart:', error);
    Alert.alert(
      'Error',
      'An unexpected error occurred. Please try again.',
      [{ text: 'OK' }]
    );
  }
};

  // Quantity handlers
  const increaseQuantity = () => {
    if (quantity < product.stock_quantity) {
      setQuantity(prev => prev + 1);
    } else {
      Alert.alert('Stock Limit', 'Cannot exceed available stock');
    }
  };

  const decreaseQuantity = () => {
    if (quantity > 1) {
      setQuantity(prev => prev - 1);
    }
  };

  useEffect(() => {
    fetchProductDetails();
  }, [productId]);

  // Format images array
  const getProductImages = () => {
    if (!product) return [];
    
    const images = [];
    if (product.image_url) {
      images.push(product.image_url);
    }
    
    // If you have multiple images in your database, add them here
    // if (product.additional_images) {
    //   images.push(...product.additional_images);
    // }
    
    return images.length > 0 ? images : ['https://via.placeholder.com/400x300/E5E7EB/9CA3AF?text=No+Image'];
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Product Details</Text>
        </View>
        
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loadingText}>Loading product details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !product) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Product Details</Text>
        </View>
        
        <View style={styles.centerContainer}>
          <Icon name="error" size={64} color="#DC2626" />
          <Text style={styles.errorTitle}>Product Not Found</Text>
          <Text style={styles.errorMessage}>
            {error || 'The product you\'re looking for doesn\'t exist.'}
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.retryButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const productImages = getProductImages();
  const isOutOfStock = product.stock_quantity === 0;
  const isLowStock = product.stock_quantity <= 5 && product.stock_quantity > 0;
  const productInCart = isInCart(product.id);
  const cartQuantity = getProductQuantityInCart(product.id);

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
        
        <Text style={styles.headerTitle}>Product Details</Text>
        
        <TouchableOpacity
          style={styles.shareButton}
          onPress={() => {
            // Implement share functionality
            Alert.alert('Share', 'Share functionality would be implemented here');
          }}
        >
          <Icon name="share" size={24} color="#111827" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Product Images */}
        <View style={styles.imageContainer}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => {
              const index = Math.floor(event.nativeEvent.contentOffset.x / width);
              setSelectedImageIndex(index);
            }}
          >
            {productImages.map((imageUri, index) => (
              <View key={index} style={styles.imageSlide}>
                <Image
                  source={{ uri: imageUri }}
                  style={styles.productImage}
                  resizeMode="cover"
                />
              </View>
            ))}
          </ScrollView>
          
          {/* Image Indicators */}
          {productImages.length > 1 && (
            <View style={styles.imageIndicators}>
              {productImages.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.indicator,
                    index === selectedImageIndex && styles.activeIndicator
                  ]}
                />
              ))}
            </View>
          )}

          {/* Stock Badge */}
          {isOutOfStock && (
            <View style={[styles.stockBadge, styles.outOfStockBadge]}>
              <Text style={styles.stockBadgeText}>Out of Stock</Text>
            </View>
          )}
          
          {isLowStock && (
            <View style={[styles.stockBadge, styles.lowStockBadge]}>
              <Text style={styles.stockBadgeText}>Low Stock</Text>
            </View>
          )}
        </View>

        {/* Product Info */}
        <View style={styles.productInfo}>
          <Text style={styles.productTitle}>{product.title}</Text>
          
          <View style={styles.priceContainer}>
            <Text style={styles.productPrice}>
              ${parseFloat(product.price).toFixed(2)}
            </Text>
            <Text style={styles.stockInfo}>
              {isOutOfStock 
                ? 'Out of Stock' 
                : `${product.stock_quantity} in stock`
              }
            </Text>
          </View>

          {/* Description */}
          <View style={styles.descriptionContainer}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.productDescription}>
              {product.description || 'No description available for this product.'}
            </Text>
          </View>

          {/* Product Details */}
          <View style={styles.detailsContainer}>
            <Text style={styles.sectionTitle}>Product Details</Text>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Category:</Text>
              <Text style={styles.detailValue}>{product.category_name || 'N/A'}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Stock:</Text>
              <Text style={styles.detailValue}>{product.stock_quantity} units</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>SKU:</Text>
              <Text style={styles.detailValue}>{product.sku || 'N/A'}</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Action Section */}
      {!isOutOfStock && (
        <View style={styles.bottomSection}>
          {/* Quantity Selector */}
          <View style={styles.quantityContainer}>
            <Text style={styles.quantityLabel}>Quantity:</Text>
            <View style={styles.quantitySelector}>
              <TouchableOpacity
                style={[styles.quantityButton, quantity <= 1 && styles.quantityButtonDisabled]}
                onPress={decreaseQuantity}
                disabled={quantity <= 1}
              >
                <Icon name="remove" size={20} color={quantity <= 1 ? "#D1D5DB" : "#374151"} />
              </TouchableOpacity>
              
              <Text style={styles.quantityText}>{quantity}</Text>
              
              <TouchableOpacity
                style={[styles.quantityButton, quantity >= product.stock_quantity && styles.quantityButtonDisabled]}
                onPress={increaseQuantity}
                disabled={quantity >= product.stock_quantity}
              >
                <Icon name="add" size={20} color={quantity >= product.stock_quantity ? "#D1D5DB" : "#374151"} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Add to Cart Button */}
          <TouchableOpacity
            style={[styles.addToCartButton, cartLoading && styles.addToCartButtonDisabled]}
            onPress={handleAddToCart}
            disabled={cartLoading || isOutOfStock}
          >
            {cartLoading ? (
              <View style={styles.addToCartContent}>
                <ActivityIndicator size="small" color="#FFFFFF" style={styles.buttonLoader} />
                <Text style={styles.addToCartText}>Adding...</Text>
              </View>
            ) : (
              <View style={styles.addToCartContent}>
                <Icon name="add-shopping-cart" size={20} color="#FFFFFF" style={styles.cartIcon} />
                <Text style={styles.addToCartText}>
                  {productInCart ? `Add More - ${(parseFloat(product.price) * quantity).toFixed(2)}` : `Add to Cart - ${(parseFloat(product.price) * quantity).toFixed(2)}`}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Show if already in cart */}
          {productInCart && (
            <View style={styles.inCartIndicator}>
              <Icon name="check-circle" size={16} color="#059669" />
              <Text style={styles.inCartText}>
                {cartQuantity} {cartQuantity === 1 ? 'item' : 'items'} in cart
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Out of Stock Message */}
      {isOutOfStock && (
        <View style={styles.outOfStockSection}>
          <Text style={styles.outOfStockText}>This product is currently out of stock</Text>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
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
  shareButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  imageContainer: {
    position: 'relative',
    height: 300,
    backgroundColor: '#F9FAFB',
  },
  imageSlide: {
    width: width,
    height: 300,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  imageIndicators: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    marginHorizontal: 4,
  },
  activeIndicator: {
    backgroundColor: '#FFFFFF',
  },
  stockBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  outOfStockBadge: {
    backgroundColor: '#DC2626',
  },
  lowStockBadge: {
    backgroundColor: '#F59E0B',
  },
  stockBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  productInfo: {
    padding: 20,
  },
  productTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 12,
    lineHeight: 32,
  },
  priceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  productPrice: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#059669',
  },
  stockInfo: {
    fontSize: 14,
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  descriptionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  productDescription: {
    fontSize: 16,
    color: '#4B5563',
    lineHeight: 24,
  },
  detailsContainer: {
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  detailLabel: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '600',
  },
  bottomSection: {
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
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  quantityLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 4,
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonDisabled: {
    backgroundColor: '#F9FAFB',
  },
  quantityText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginHorizontal: 16,
    minWidth: 32,
    textAlign: 'center',
  },
  addToCartButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addToCartButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  addToCartContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartIcon: {
    marginRight: 8,
  },
  buttonLoader: {
    marginRight: 8,
  },
  addToCartText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  inCartIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
  },
  inCartText: {
    fontSize: 14,
    color: '#059669',
    fontWeight: '500',
    marginLeft: 6,
  },
  outOfStockSection: {
    backgroundColor: '#FEF2F2',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#FECACA',
    alignItems: 'center',
  },
  outOfStockText: {
    fontSize: 16,
    color: '#DC2626',
    fontWeight: '600',
  },
  centerContainer: {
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
});

export default ProductDetailScreen;