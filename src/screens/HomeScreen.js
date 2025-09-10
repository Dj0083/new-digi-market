import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  Image, 
  ScrollView, 
  StyleSheet,
  ActivityIndicator,
  Alert,
  FlatList
} from 'react-native';
import { MaterialIcons, Feather } from '@expo/vector-icons';
import { useCart } from '../context/CartContext';

const HomeScreen = ({ navigation }) => {
  const [favorites, setFavorites] = useState(new Set());
  const [products, setProducts] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const { totalItems } = useCart();

  const toggleFavorite = (id) => {
    const newFavorites = new Set(favorites);
    if (newFavorites.has(id)) {
      newFavorites.delete(id);
    } else {
      newFavorites.add(id);
    }
    setFavorites(newFavorites);
  };

  // API Configuration
  const API_BASE_URL = 'http://192.168.43.219:5000/api';

  // Fetch products from API
  const fetchProducts = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products`);
      const data = await response.json();
      
      if (data.success && data.products) {
        // Separate featured products (first 4) and recommended products
        setFeaturedProducts(data.products.slice(0, 4));
        setProducts(data.products.slice(4, 16)); // Show more products (up to 12)
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      Alert.alert('Error', 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Dynamic category navigation
  const handleCategoryPress = (categoryName) => {
    navigation.navigate('Category', { category: categoryName });
  };

  // Handle product press - Navigate to individual product detail
  const handleProductPress = (product) => {
    console.log('Navigating to product:', product.id, product.title);
    
    // Navigate to ProductDetail screen with complete product data
    navigation.navigate('ProductDetail', { 
      productId: product.id,
      product: {
        id: product.id,
        title: product.title,
        description: product.description,
        price: product.price,
        stock_quantity: product.stock_quantity,
        image_url: product.image_url,
        category_id: product.category_id,
        category_name: product.category_name,
        user_id: product.user_id,
        status: product.status,
        created_at: product.created_at
      }
    });
  };

  // Updated Sri Lankan categories with authentic images
  const categories = [
    { 
      id: 1, 
      name: 'Handloom', 
      image: 'https://media.timeout.com/images/102436777/image.jpg'
    },
    { 
      id: 2, 
      name: 'Clay and Ceramic products', 
      image: 'https://thumbs.dreamstime.com/b/various-ceramic-products-clay-presented-there-comfortable-functional-items-different-shape-food-drink-144579699.jpg'
    },
    { 
      id: 6, 
      name: 'Handmade Jewelry', 
      image: 'https://tse3.mm.bing.net/th/id/OIP.TRPVJrq1Ja_eYNmGfQq6jAHaJx?rs=1&pid=ImgDetMain&o=7&rm=3'
    },
    { 
      id: 7, 
      name: 'Spices', 
      image: 'https://tse2.mm.bing.net/th/id/OIP.9Zc0fo9Qo5mI4MB4xiQg8AHaEO?rs=1&pid=ImgDetMain&o=7&rm=3'
    }
  ];

  // Handle search
  const handleSearch = () => {
    if (searchQuery.trim()) {
      navigation.navigate('SearchResults', { query: searchQuery });
    }
  };

  // Render product card component
  const renderProductCard = (product, isHorizontal = false) => (
    <TouchableOpacity 
      key={product.id} 
      style={[styles.productCard, isHorizontal && styles.horizontalProductCard]}
      onPress={() => handleProductPress(product)} // Use the dedicated function
      activeOpacity={0.7} // Add visual feedback
    >
      <View style={styles.productImageContainer}>
        <Image 
          source={{ 
            uri: product.image_url || 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=300&h=200&fit=crop&crop=center'
          }} 
          style={[styles.productImage, isHorizontal && styles.horizontalProductImage]} 
          resizeMode="cover" // Ensure proper image display
        />
        <TouchableOpacity 
          onPress={(e) => {
            e.stopPropagation(); // Prevent triggering product press
            toggleFavorite(product.id);
          }}
          style={styles.favoriteButton}
          activeOpacity={0.7}
        >
          <MaterialIcons 
            name={favorites.has(product.id) ? "favorite" : "favorite-border"} 
            size={18} 
            color={favorites.has(product.id) ? "#EF4444" : "#9CA3AF"} 
          />
        </TouchableOpacity>
        
        {/* Stock badge */}
        {product.stock_quantity <= 5 && product.stock_quantity > 0 && (
          <View style={styles.lowStockBadge}>
            <Text style={styles.stockBadgeText}>Low Stock</Text>
          </View>
        )}
        
        {product.stock_quantity === 0 && (
          <View style={styles.outOfStockBadge}>
            <Text style={styles.stockBadgeText}>Out of Stock</Text>
          </View>
        )}
      </View>
      <View style={[styles.productInfo, isHorizontal && styles.horizontalProductInfo]}>
        <Text style={styles.productName} numberOfLines={2}>
          {product.title}
        </Text>
        <Text style={styles.productCategory}>
          {product.category_name || 'General'}
        </Text>
        <View style={styles.productFooter}>
          <Text style={styles.productPrice}>
            Rs. {parseFloat(product.price).toLocaleString()}
          </Text>
          <Text style={styles.stockText}>
            {product.stock_quantity > 0 ? `${product.stock_quantity} left` : 'Out of stock'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <MaterialIcons name="menu" size={24} color="white" />
          <Text style={styles.headerTitle}>Sri Lankan Marketplace</Text>
          <View style={styles.headerRight}>
            <TouchableOpacity 
              onPress={() => navigation.navigate('Cart')}
              style={styles.cartButton}
            >
              <MaterialIcons name="shopping-cart" size={24} color="white" />
              {totalItems > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{totalItems}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
              <Image
                source={require('../../assets/profile.png')}
                style={styles.profileImage}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <MaterialIcons name="search" size={20} color="#9CA3AF" style={{ marginRight: 12 }} />
            <TextInput 
              placeholder="Search authentic Sri Lankan products..." 
              style={styles.searchInput}
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />
          </View>
          <TouchableOpacity style={styles.filterButton}>
            <Feather name="filter" size={24} color="#4B5563" />
          </TouchableOpacity>
        </View>

        {/* Categories */}
        <View style={styles.categoriesContainer}>
          {categories.map((category) => (
            <TouchableOpacity 
              key={category.id} 
              style={styles.categoryItem}
              onPress={() => handleCategoryPress(category.name)}
            >
              <View style={styles.categoryCircle}>
                <Image 
                  source={{ uri: category.image }} 
                  style={styles.categoryImage}
                  onError={() => console.log('Failed to load image for', category.name)}
                />
              </View>
              <Text style={styles.categoryText}>{category.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Featured Section */}
        <View style={styles.featuredSection}>
          <View style={styles.featuredContent}>
            <Text style={styles.featuredTitle}>Woven Floor Mat</Text>
            <Text style={styles.featuredSubtitle}>Natural fiber mat 4x6 feet</Text>
            <TouchableOpacity 
              style={styles.buyButton}
              onPress={() => handleCategoryPress('Reed and Cane Products')} 
            >
              <Text style={styles.buyButtonText}>Explore Now</Text>
            </TouchableOpacity>
          </View>
          <Image 
            source={{ uri: 'https://cdn.shopify.com/s/files/1/0074/9217/3871/products/CS_WovenCoirMats8_1024x1024@2x.jpg?v=1626317374' }} 
            style={styles.featuredImage} 
          />
        </View>

        {/* Gallery Section - Showcase */}
        <View style={styles.gallerySection}>
          <View style={styles.galleryItem}>
            <Image 
              source={{ uri: 'https://i.etsystatic.com/10428479/r/il/75b7f0/4258375610/il_fullxfull.4258375610_pt2p.jpg' }} 
              style={styles.galleryImage} 
            />
            <View style={styles.galleryOverlay}>
              <Text style={styles.galleryText}>Traditional silver Jewelry</Text>
            </View>
            <TouchableOpacity 
              style={StyleSheet.absoluteFill} 
            
              onPress={() => handleCategoryPress('Handmade Jewelry')} 
            >
              
            </TouchableOpacity>
            
          </View>
          <View style={styles.galleryItem}>
            
            <Image 
              source={{ uri: 'https://th.bing.com/th/id/R.61d81840841ab8803df1a76ca5d90bf9?rik=OvYp32IMTNWRlA&pid=ImgRaw&r=0' }} 
              style={styles.galleryImage} 
            />
            <View style={styles.galleryOverlay}>
              <Text style={styles.galleryText}>Herbal Face Soap</Text>
            </View>
            <TouchableOpacity 
              style={StyleSheet.absoluteFill} 
            
              onPress={() => handleCategoryPress('Handmade Soaps & Skincare')} // Example category
            ></TouchableOpacity>
          </View>
        </View>

        {/* Featured Products Section */}
        {!loading && featuredProducts.length > 0 && (
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Featured Products</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Products')}>
                <Text style={styles.viewAllText}>View all</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              horizontal
              data={featuredProducts}
              renderItem={({ item }) => renderProductCard(item, true)}
              keyExtractor={(item) => `featured-${item.id}`}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            />
          </View>
        )}

        {/* Recommended Section */}
        <View style={styles.recommendedContainer}>
          <View style={styles.recommendedHeader}>
            <Text style={styles.recommendedTitle}>Recommended for you</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Products')}>
              <Text style={styles.viewAllText}>View all</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.gallerySection}>
            <View style={styles.galleryItem}>
              <Image 
                source={{ uri: 'https://i.pinimg.com/originals/15/ae/0b/15ae0be807b1dfa7103e6d77b22410e9.jpg' }} 
                style={styles.galleryImage} 
              />
              <View style={styles.galleryOverlay}>
                <Text style={styles.galleryText}>Carved Wall Panel</Text>
              </View>
              <TouchableOpacity 
                style={StyleSheet.absoluteFill}
                onPress={() => handleCategoryPress('Wood Furniture & Carving')} // Example category
              >
              </TouchableOpacity>
            </View>
            <View style={styles.galleryItem}>
              <Image 
                source={{ uri: 'https://www.boredart.com/wp-content/uploads/2014/06/handmade-greeting-card-designs-23.jpg' }} 
                style={styles.galleryImage} 
              />
              <View style={styles.galleryOverlay}>
                <Text style={styles.galleryText}>Handicraft</Text>
              </View>
              <TouchableOpacity 
                style={StyleSheet.absoluteFill} 
                onPress={() => handleCategoryPress('Handmade Paper & Recycled Stationery')} // Example category
              ></TouchableOpacity>
            </View>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#8B5CF6" />
              <Text style={styles.loadingText}>Loading products...</Text>
            </View>
          ) : (
            <View style={styles.productsGrid}>
              {products.map((product) => renderProductCard(product))}
            </View>
          )}

          {/* Load more button */}
          {!loading && products.length > 0 && (
            <TouchableOpacity 
              style={styles.loadMoreButton}
              onPress={() => navigation.navigate('Products')}
            >
              <Text style={styles.loadMoreText}>Load More Products</Text>
              <MaterialIcons name="arrow-forward" size={16} color="#8B5CF6" />
            </TouchableOpacity>
          )}

          {/* No products message */}
          {!loading && products.length === 0 && featuredProducts.length === 0 && (
            <View style={styles.noProductsContainer}>
              <MaterialIcons name="inventory-2" size={64} color="#D1D5DB" />
              <Text style={styles.noProductsTitle}>No products available</Text>
              <Text style={styles.noProductsMessage}>Check back later for new arrivals</Text>
            </View>
          )}

          {/* Special Offers Section */}
          <View style={styles.specialOffersSection}>
            <Text style={styles.sectionTitle}>Special Offers</Text>
            <View style={styles.offerCard}>
              <View style={styles.offerContent}>
                <Text style={styles.offerTitle}>Get 20% Off</Text>
                <Text style={styles.offerSubtitle}>On all handloom products</Text>
                <TouchableOpacity 
                  style={styles.offerButton}
                  onPress={() => handleCategoryPress('Handloom')}
                >
                  <Text style={styles.offerButtonText}>Shop Now</Text>
                </TouchableOpacity>
              </View>
              <Image 
                source={{ uri: 'https://images.unsplash.com/photo-1594736797933-d0401ba2fe65?w=150&h=100&fit=crop&crop=center' }} 
                style={styles.offerImage} 
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#8B5CF6' 
  },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    padding: 16, 
    paddingTop: 48 
  },
  headerTitle: { 
    color: 'white', 
    fontSize: 18, 
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 16
  },
  headerRight: { 
    flexDirection: 'row', 
    alignItems: 'center',
    gap: 12
  },
  cartButton: {
    position: 'relative'
  },
  cartBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#8B5CF6'
  },
  cartBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold'
  },
  profileImage: { 
    width: 35, 
    height: 35, 
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'white'
  },
  searchContainer: { 
    flexDirection: 'row', 
    paddingHorizontal: 16, 
    marginBottom: 24, 
    gap: 12 
  },
  searchBar: { 
    flex: 1, 
    backgroundColor: 'white', 
    borderRadius: 12, 
    paddingHorizontal: 16, 
    paddingVertical: 12, 
    flexDirection: 'row', 
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  searchInput: { 
    flex: 1, 
    fontSize: 16, 
    color: '#374151' 
  },
  filterButton: { 
    backgroundColor: 'white', 
    borderRadius: 12, 
    padding: 12, 
    alignItems: 'center', 
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  categoriesContainer: { 
    flexDirection: 'row', 
    justifyContent: 'space-around', 
    paddingHorizontal: 16, 
    marginBottom: 24 
  },
  categoryItem: { 
    alignItems: 'center',
    flex: 1
  },
  categoryCircle: { 
    width: 70, 
    height: 70, 
    backgroundColor: 'white', 
    borderRadius: 35, 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginBottom: 8, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.15, 
    shadowRadius: 4, 
    elevation: 4 
  },
  categoryImage: { 
    width: 55, 
    height: 55, 
    borderRadius: 27 
  },
  categoryText: { 
    color: 'white', 
    fontSize: 12, 
    fontWeight: '600', 
    textAlign: 'center' 
  },
  featuredSection: { 
    backgroundColor: 'white', 
    marginHorizontal: 16, 
    borderRadius: 16, 
    padding: 20, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5
  },
  featuredContent: { 
    flex: 1 
  },
  featuredTitle: { 
    fontSize: 24, 
    fontWeight: 'bold', 
    color: '#8B5CF6', 
    marginBottom: 4 
  },
  featuredSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12
  },
  buyButton: { 
    backgroundColor: '#1F2937', 
    paddingHorizontal: 20, 
    paddingVertical: 10, 
    borderRadius: 8, 
    alignSelf: 'flex-start' 
  },
  buyButtonText: { 
    color: 'white', 
    fontWeight: '600',
    fontSize: 14
  },
  featuredImage: { 
    width: 100, 
    height: 80, 
    borderRadius: 8 
  },
  gallerySection: { 
    flexDirection: 'row', 
    paddingHorizontal: 16, 
    marginBottom: 24, 
    gap: 12 
  },
  galleryItem: { 
    flex: 1, 
    backgroundColor: 'white', 
    borderRadius: 16, 
    overflow: 'hidden',
    position: 'relative'
  },
  galleryImage: { 
    width: '100%', 
    height: 120 
  },
  galleryOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 12
  },
  galleryText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14
  },
  sectionContainer: {
    marginBottom: 24
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 16
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white'
  },
  horizontalList: {
    paddingHorizontal: 16
  },
  horizontalProductCard: {
    width: 160,
    marginRight: 12
  },
  horizontalProductImage: {
    height: 100
  },
  horizontalProductInfo: {
    padding: 8
  },
  recommendedContainer: { 
    backgroundColor: 'white', 
    borderTopLeftRadius: 24, 
    borderTopRightRadius: 24, 
    paddingHorizontal: 16, 
    paddingTop: 24, 
    paddingBottom: 100 
  },
  recommendedHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 20 
  },
  recommendedTitle: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: '#1F2937' 
  },
  viewAllText: { 
    color: '#8B5CF6', 
    fontWeight: '600' 
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40
  },
  loadingText: {
    marginTop: 12,
    color: '#6B7280',
    fontSize: 16
  },
  productsGrid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'space-between' 
  },
  productCard: { 
    width: '48%', 
    backgroundColor: 'white', 
    borderRadius: 12, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.1, 
    shadowRadius: 4, 
    elevation: 3, 
    overflow: 'hidden', 
    marginBottom: 16 
  },
  productImageContainer: { 
    position: 'relative' 
  },
  productImage: { 
    width: '100%', 
    height: 120 
  },
  favoriteButton: { 
    position: 'absolute', 
    top: 8, 
    right: 8, 
    backgroundColor: 'white', 
    borderRadius: 16, 
    width: 32, 
    height: 32, 
    alignItems: 'center', 
    justifyContent: 'center', 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 1 }, 
    shadowOpacity: 0.2, 
    shadowRadius: 2, 
    elevation: 2 
  },
  lowStockBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4
  },
  outOfStockBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#EF4444',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4
  },
  stockBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '600'
  },
  productInfo: { 
    padding: 12 
  },
  productName: { 
    fontWeight: '600', 
    color: '#1F2937', 
    marginBottom: 4, 
    fontSize: 14,
    lineHeight: 18
  },
  productCategory: {
    fontSize: 12,
    color: '#8B5CF6',
    marginBottom: 8,
    fontWeight: '500'
  },
  productFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  productPrice: { 
    color: '#059669', 
    fontWeight: 'bold', 
    fontSize: 16 
  },
  stockText: {
    fontSize: 11,
    color: '#6B7280'
  },
  loadMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 16,
    gap: 8
  },
  loadMoreText: {
    color: '#8B5CF6',
    fontWeight: '600',
    fontSize: 16
  },
  noProductsContainer: {
    alignItems: 'center',
    paddingVertical: 40
  },
  noProductsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8
  },
  noProductsMessage: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center'
  },
  specialOffersSection: {
    marginTop: 32
  },
  offerCard: {
    backgroundColor: '#FEF3C7',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16
  },
  offerContent: {
    flex: 1
  },
  offerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#92400E',
    marginBottom: 4
  },
  offerSubtitle: {
    fontSize: 14,
    color: '#A16207',
    marginBottom: 12
  },
  offerButton: {
    backgroundColor: '#D97706',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'flex-start'
  },
  offerButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14
  },
  offerImage: {
    width: 80,
    height: 60,
    borderRadius: 8
  }
});

export default HomeScreen;