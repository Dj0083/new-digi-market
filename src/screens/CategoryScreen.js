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

const { width } = Dimensions.get('window');

const CategoryScreen = ({ navigation }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // API Configuration
  const API_BASE_URL = 'http://192.168.43.219:5000/api';

  // Fetch categories from database
  const fetchCategories = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE_URL}/categories`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      
      if (data.success && data.categories) {
        // Add isHot property to some categories for visual appeal
        const categoriesWithHot = data.categories.map(category => ({
          ...category,
          isHot: category.name.includes('Spice') || 
                 category.name.includes('Handloom') || 
                 category.name.includes('Bamboo') || 
                 category.name.includes('Ayurvedic') ||
                 category.name.includes('Jewelry') ||
                 category.name.includes('Textile')
        }));
        
        setCategories(categoriesWithHot);
        console.log('Categories loaded:', categoriesWithHot.length);
      }
    } catch (err) {
      setError(`Connection failed: ${err.message}`);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchCategories();
    setRefreshing(false);
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Handle category click - navigate to ProductsScreen
  const handleCategoryClick = (category) => {
    if (navigation) {
      navigation.navigate('Products', {
        categoryId: category.id,
        categoryName: category.name
      });
    } else {
      // Fallback for testing without navigation
      Alert.alert(
        'Category Selected', 
        `${category.name}\n\nID: ${category.id}\n\nWould navigate to products screen with this category's products`
      );
    }
  };

  // Filter categories based on search
  const getFilteredCategories = () => {
    if (!searchTerm) return categories;
    
    return categories.filter(category =>
      category.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  // Render category card
  const renderCategoryCard = (category, index) => (
    <TouchableOpacity
      key={category.id}
      style={[
        styles.categoryCard,
        index % 2 === 0 ? styles.categoryCardLeft : styles.categoryCardRight
      ]}
      onPress={() => handleCategoryClick(category)}
      activeOpacity={0.8}
    >
      <View style={styles.categoryImageContainer}>
        <Image
          source={{ 
            uri: category.image_url || 'https://via.placeholder.com/200x150/E5E7EB/9CA3AF?text=No+Image'
          }}
          style={styles.categoryImage}
          resizeMode="cover"
        />
        {category.isHot && (
          <View style={styles.hotBadge}>
            <Text style={styles.hotBadgeText}>HOT</Text>
          </View>
        )}
        
        {/* Overlay for better text readability */}
        <View style={styles.categoryOverlay} />
        
        {/* Category info overlay */}
        <View style={styles.categoryInfo}>
          <Text style={styles.categoryName} numberOfLines={2}>
            {category.name}
          </Text>
          
          <View style={styles.categoryMeta}>
            <Text style={styles.productCount}>
              {category.product_count || 0} items
            </Text>
            <Icon name="arrow-forward" size={16} color="#FFFFFF" />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const filteredCategories = getFilteredCategories();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Categories</Text>
          
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.iconButton}>
              <Icon name="camera-alt" size={24} color="#6B7280" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.searchButton}>
              <Icon name="search" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Icon name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search categories"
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

       
      </View>

      {/* Main Content */}
      <View style={styles.mainContent}>
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.loadingText}>Loading categories...</Text>
          </View>
        ) : error ? (
          <View style={styles.centerContainer}>
            <Icon name="error" size={48} color="#DC2626" />
            <Text style={styles.errorTitle}>Connection Failed</Text>
            <Text style={styles.errorMessage}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchCategories}>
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
            {/* Content Header */}
            <View style={styles.contentHeader}>
              <Text style={styles.contentHeaderTitle}>
                {searchTerm ? `Search results for "${searchTerm}"` : 'Shop by category'}
              </Text>
              <Text style={styles.contentHeaderSubtitle}>
                {filteredCategories.length} {filteredCategories.length === 1 ? 'category' : 'categories'} found
              </Text>
            </View>

            {/* Categories Grid */}
            {filteredCategories.length > 0 ? (
              <View style={styles.categoriesGrid}>
                {filteredCategories.map((category, index) => 
                  renderCategoryCard(category, index)
                )}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Icon name="search-off" size={48} color="#D1D5DB" />
                <Text style={styles.emptyStateTitle}>
                  {searchTerm ? 'No categories found' : 'No categories available'}
                </Text>
                <Text style={styles.emptyStateSubtitle}>
                  {searchTerm 
                    ? 'Try adjusting your search terms' 
                    : 'Check your database connection'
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

      

      
      {/* Floating Action Button */}
      <TouchableOpacity style={styles.floatingActionButton}>
        <Icon name="filter-list" size={24} color="#FFFFFF" />
      </TouchableOpacity>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    padding: 8,
    borderRadius: 8,
  },
  searchButton: {
    backgroundColor: '#000000',
    padding: 8,
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    position: 'relative',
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
  promoBanner: {
    backgroundColor: '#FFF7ED',
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  promoContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  promoText: {
    fontSize: 14,
    color: '#059669',
    fontWeight: '500',
  },
  mainContent: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingBottom: 20,
  },
  contentHeader: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  contentHeaderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  contentHeaderSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  categoriesGrid: {
    padding: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryCard: {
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
  categoryCardLeft: {
    marginRight: 8,
  },
  categoryCardRight: {
    marginLeft: 8,
  },
  categoryImageContainer: {
    position: 'relative',
    height: 150,
  },
  categoryImage: {
    width: '100%',
    height: '100%',
  },
  categoryOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  categoryInfo: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 12,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 6,
    lineHeight: 16,
  },
  categoryMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productCount: {
    fontSize: 12,
    color: '#FFFFFF',
    opacity: 0.9,
  },
  hotBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FF6B35',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    zIndex: 1,
  },
  hotBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFFFFF',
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
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingVertical: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    position: 'relative',
  },
  navItemActive: {
    // Active state styling
  },
  navText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  navTextActive: {
    color: '#EF4444',
    fontWeight: '600',
  },
  navBadge: {
    position: 'absolute',
    top: 4,
    right: '35%',
    backgroundColor: '#EF4444',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  navBadgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  cartBadge: {
    position: 'absolute',
    top: 4,
    right: '30%',
    backgroundColor: '#F59E0B',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadgeText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  floatingActionButton: {
    position: 'absolute',
    bottom: 90,
    right: 20,
    backgroundColor: '#2563EB',
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
});

export default CategoryScreen;