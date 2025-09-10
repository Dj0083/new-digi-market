import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  Image, 
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  Dimensions,
  Alert
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import FloatingCartButton from '../components/FloatingCartButton';
import { useCart } from '../context/CartContext';

const { width } = Dimensions.get('window');

const ProductsScreen = ({ route, navigation }) => {
  const { categoryId, categoryName } = route.params;
  const { addToCart, loading: cartLoading, totalItems } = useCart(); // Added totalItems
  const [searchTerm, setSearchTerm] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [sortBy, setSortBy] = useState('name'); // name, price_low, price_high

  // API Configuration
  const API_BASE_URL = 'http://192.168.43.219:5000/api';

  // Fetch products by category
  const fetchProducts = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/products/category/${categoryId}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      
      if (data.success && data.products) {
        setProducts(data.products);
        console.log('Products loaded:', data.products.length);
      } else {
        setProducts([]);
      }
    } catch (err) {
      setError(`Failed to load products: ${err.message}`);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchProducts();
    setRefreshing(false);
  };

  useEffect(() => {
    fetchProducts();
  }, [categoryId]);

  // Handle add to cart
  const handleAddToCart = async (product) => {
    try {
      const result = await addToCart(product, 1); // Add 1 quantity
      
      if (result.success) {
        Alert.alert(
          'Added to Cart',
          `"${product.title}" has been added to your cart.`,
          [
            { text: 'Continue Shopping', style: 'cancel' },
            { 
              text: 'View Cart', 
              onPress: () => navigation.navigate('Cart')
            }
          ]
        );
      } else {
        Alert.alert('Error', result.message || 'Failed to add item to cart');
      }
    } catch (error) {
      console.error('Add to cart error:', error);
      Alert.alert('Error', 'Failed to add item to cart. Please try again.');
    }
  };

  // Handle product click
  const handleProductClick = (product) => {
    if (navigation) {
      navigation.navigate('ProductDetail', {
        productId: product.id,
        product: product
      });
    } else {
      Alert.alert(
        'Product Selected', 
        `${product.title}\nPrice: $${product.price}\nStock: ${product.stock_quantity}`
      );
    }
  };

  // Filter and sort products
  const getFilteredAndSortedProducts = () => {
    let filtered = products;
    
    // Filter by search term
    if (searchTerm) {
      filtered = products.filter(product =>
        product.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    // Sort products
    switch (sortBy) {
      case 'price_low':
        filtered = filtered.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
        break;
      case 'price_high':
        filtered = filtered.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
        break;
      case 'name':
      default:
        filtered = filtered.sort((a, b) => a.title.localeCompare(b.title));
        break;
    }
    
    return filtered;
  };

  // Render product card
  const renderProductCard = (product) => (
    <TouchableOpacity
      key={product.id}
      style={styles.productCard}
      onPress={() => handleProductClick(product)}
      activeOpacity={0.8}
    >
      <View style={styles.productImageContainer}>
        <Image
          source={{ 
            uri: product.image_url || 'https://via.placeholder.com/200x150/E5E7EB/9CA3AF?text=No+Image'
          }}
          style={styles.productImage}
          resizeMode="cover"
        />
        
        {product.stock_quantity <= 5 && product.stock_quantity > 0 && (
          <View style={styles.lowStockBadge}>
            <Text style={styles.badgeText}>Low Stock</Text>
          </View>
        )}
        
        {product.stock_quantity === 0 && (
          <View style={[styles.lowStockBadge, { backgroundColor: '#DC2626' }]}>
            <Text style={styles.badgeText}>Out of Stock</Text>
          </View>
        )}
      </View>
      
      <View style={styles.productInfo}>
        <Text style={styles.productTitle} numberOfLines={2}>
          {product.title}
        </Text>
        
        <Text style={styles.productDescription} numberOfLines={2}>
          {product.description || 'No description available'}
        </Text>
        
        <View style={styles.productFooter}>
          <View style={styles.priceContainer}>
            <Text style={styles.productPrice}>
              ${parseFloat(product.price).toFixed(2)}
            </Text>
            <Text style={styles.stockText}>
              Stock: {product.stock_quantity}
            </Text>
          </View>
          
          <TouchableOpacity 
            style={[
              styles.addButton,
              (product.stock_quantity === 0 || cartLoading) && styles.addButtonDisabled
            ]}
            disabled={product.stock_quantity === 0 || cartLoading}
            onPress={() => handleAddToCart(product)}
          >
            {cartLoading ? (
              <ActivityIndicator size={16} color="#FFFFFF" />
            ) : (
              <Icon 
                name={product.stock_quantity === 0 ? "block" : "add-shopping-cart"} 
                size={20} 
                color="#FFFFFF" 
              />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  const filteredProducts = getFilteredAndSortedProducts();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation?.goBack()}
          >
            <Icon name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
          
          <View style={styles.headerTitle}>
            <Text style={styles.title} numberOfLines={1}>
              {categoryName}
            </Text>
            <Text style={styles.subtitle}>
              {products.length} {products.length === 1 ? 'product' : 'products'}
            </Text>
          </View>
          
          {/* Cart Button with Item Count */}
          <TouchableOpacity 
            style={styles.cartButton}
            onPress={() => navigation.navigate('Cart')}
          >
            <Icon name="shopping-cart" size={24} color="#111827" />
            {totalItems > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{totalItems}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Icon name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products"
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholderTextColor="#9CA3AF"
          />
          {searchTerm ? (
            <TouchableOpacity 
              style={styles.clearSearchButton}
              onPress={() => setSearchTerm('')}
            >
              <Icon name="clear" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Sort Options */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.sortContainer}
        >
          <TouchableOpacity 
            style={[styles.sortButton, sortBy === 'name' && styles.sortButtonActive]}
            onPress={() => setSortBy('name')}
          >
            <Text style={[styles.sortButtonText, sortBy === 'name' && styles.sortButtonTextActive]}>
              Name
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.sortButton, sortBy === 'price_low' && styles.sortButtonActive]}
            onPress={() => setSortBy('price_low')}
          >
            <Text style={[styles.sortButtonText, sortBy === 'price_low' && styles.sortButtonTextActive]}>
              Price: Low to High
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.sortButton, sortBy === 'price_high' && styles.sortButtonActive]}
            onPress={() => setSortBy('price_high')}
          >
            <Text style={[styles.sortButtonText, sortBy === 'price_high' && styles.sortButtonTextActive]}>
              Price: High to Low
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Main Content */}
      <View style={styles.mainContent}>
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.loadingText}>Loading products...</Text>
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <Icon name="error" size={48} color="#DC2626" />
            <Text style={styles.errorTitle}>Failed to Load Products</Text>
            <Text style={styles.errorMessage}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchProducts}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            contentContainerStyle={styles.scrollViewContent}
          >
            {filteredProducts.length > 0 ? (
              <View style={styles.productsGrid}>
                {filteredProducts.map((product) => 
                  renderProductCard(product)
                )}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Icon name="inventory-2" size={48} color="#D1D5DB" />
                <Text style={styles.emptyStateTitle}>
                  {searchTerm ? 'No products found' : 'No products available'}
                </Text>
                <Text style={styles.emptyStateSubtitle}>
                  {searchTerm 
                    ? 'Try adjusting your search terms' 
                    : 'This category doesn\'t have any products yet'
                  }
                </Text>
                {searchTerm && (
                  <TouchableOpacity 
                    style={styles.clearSearchButtonLarge}
                    onPress={() => setSearchTerm('')}
                  >
                    <Text style={styles.clearSearchButtonText}>Clear search</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </ScrollView>
        )}
      </View>
      
      {/* Floating Cart Button */}
      <FloatingCartButton />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  headerTitle: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  cartButton: {
    padding: 8,
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  searchContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
    paddingVertical: 0,
  },
  clearSearchButton: {
    padding: 4,
    marginLeft: 8,
  },
  sortContainer: {
    marginBottom: 8,
  },
  sortButton: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  sortButtonActive: {
    backgroundColor: '#2563EB',
  },
  sortButtonText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  sortButtonTextActive: {
    color: '#FFFFFF',
  },
  mainContent: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingBottom: 80, // Added more padding for floating button
  },
  productsGrid: {
    padding: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  productCard: {
    width: (width - 48) / 2,
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  productImageContainer: {
    position: 'relative',
    height: 120,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  lowStockBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#F59E0B',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  productInfo: {
    padding: 12,
  },
  productTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
    lineHeight: 18,
  },
  productDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
    lineHeight: 16,
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceContainer: {
    flex: 1,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#059669',
    marginBottom: 2,
  },
  stockText: {
    fontSize: 11,
    color: '#6B7280',
  },
  addButton: {
    backgroundColor: '#2563EB',
    borderRadius: 8,
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#DC2626',
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  clearSearchButtonLarge: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  clearSearchButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default ProductsScreen;