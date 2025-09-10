import React, { useState, useEffect } from "react";
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  TouchableOpacity, 
  ScrollView, 
  Alert, 
  BackHandler,
  ActivityIndicator,
  RefreshControl
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function ProfileScreen({ navigation }) {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // API Configuration
  const API_BASE_URL = 'http://192.168.43.219:5000/api';

  // Fetch user profile data
  const fetchUserProfile = async () => {
    try {
      const token = await AsyncStorage.getItem("authToken");
      if (!token) {
        navigation.replace('Login');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/user/profile`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        setUserData(data.user);
      } else {
        if (response.status === 401) {
          // Token expired or invalid
          await AsyncStorage.removeItem("authToken");
          navigation.replace('Login');
        } else {
          Alert.alert('Error', data.message || 'Failed to load profile');
        }
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      Alert.alert('Error', 'Failed to load profile. Please check your connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Handle pull to refresh
  const onRefresh = () => {
    setRefreshing(true);
    fetchUserProfile();
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchUserProfile();
    });

    return unsubscribe;
  }, [navigation]);

  const handleLogout = async () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              const token = await AsyncStorage.getItem("authToken");
              
              // Call logout API endpoint if available
              if (token) {
                try {
                  await fetch(`${API_BASE_URL}/auth/logout`, {
                    method: 'POST',
                    headers: {
                      'Authorization': `Bearer ${token}`,
                      'Content-Type': 'application/json',
                    },
                  });
                } catch (error) {
                  console.log('Logout API call failed:', error);
                }
              }

              // Clear local storage
              await AsyncStorage.multiRemove(['authToken', 'userData']);
              
              // Navigate to login screen instead of exiting app
              navigation.replace('Login');
              
            } catch (error) {
              console.error('Logout error:', error);
              Alert.alert("Error", "Something went wrong while logging out.");
            }
          },
        },
      ],
    );
  };

  // Format date for member since
  const formatMemberSince = (dateString) => {
    if (!dateString) return 'Member since 2025';
    const date = new Date(dateString);
    return `Member since ${date.getFullYear()}`;
  };

  // Get user initials for avatar fallback
  const getUserInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#007bff" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header / User Info */}
      <View style={styles.header}>
        {userData?.profile_image ? (
          <Image
            source={{ uri: userData.profile_image }}
            style={styles.profileImage}
            onError={() => console.log('Failed to load profile image')}
          />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>
              {getUserInitials(userData?.full_name || userData?.username)}
            </Text>
          </View>
        )}
        <View>
          <Text style={styles.username}>
            Hi, {userData?.full_name?.split(' ')[0] || userData?.username || 'User'}
          </Text>
          <Text style={styles.subtext}>
            {formatMemberSince(userData?.created_at)}
          </Text>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => navigation.navigate("EditProfile", { userData })}
          >
            <Text style={{ color: "#007bff", fontWeight: "600" }}>
              Edit Profile
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      
      {/* Section: Personal Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Information</Text>
        
        <TouchableOpacity 
          style={styles.menuItem} 
          onPress={() => navigation.navigate("EditProfile", { userData })}
        >
          <Ionicons name="person-outline" size={22} color="#333" />
          <View style={styles.menuContent}>
            <Text style={styles.menuText}>Full Name</Text>
            <Text style={styles.menuSubtext}>
              {userData?.full_name || userData?.username || 'Not provided'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem} 
          onPress={() => navigation.navigate("EditProfile", { userData })}
        >
          <Ionicons name="mail-outline" size={22} color="#333" />
          <View style={styles.menuContent}>
            <Text style={styles.menuText}>Email Address</Text>
            <Text style={styles.menuSubtext}>
              {userData?.email || 'Not provided'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem} 
          onPress={() => navigation.navigate("EditProfile", { userData })}
        >
          <Ionicons name="call-outline" size={22} color="#333" />
          <View style={styles.menuContent}>
            <Text style={styles.menuText}>Phone Number</Text>
            <Text style={styles.menuSubtext}>
              {userData?.phone || 'Not provided'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem} 
          onPress={() => navigation.navigate("EditProfile", { userData })}
        >
          <Ionicons name="location-outline" size={22} color="#333" />
          <View style={styles.menuContent}>
            <Text style={styles.menuText}>Address</Text>
            <Text style={styles.menuSubtext}>
              {userData?.address || 'Not provided'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        {/* Account Status */}
        <View style={styles.menuItem}>
          <Ionicons name="shield-checkmark-outline" size={22} color="#333" />
          <View style={styles.menuContent}>
            <Text style={styles.menuText}>Account Status</Text>
            <Text style={[
              styles.menuSubtext, 
              { color: userData?.is_active ? '#28a745' : '#dc3545' }
            ]}>
              {userData?.is_active ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </View>
      </View>

      {/* Section: Account Statistics */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account Overview</Text>
        
        <TouchableOpacity 
          style={styles.menuItem} 
          onPress={() => navigation.navigate("OrderHistory")}
        >
          <Ionicons name="bag-outline" size={22} color="#333" />
          <View style={styles.menuContent}>
            <Text style={styles.menuText}>Order History</Text>
            <Text style={styles.menuSubtext}>View your past orders</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem} 
          onPress={() => navigation.navigate("Favorites")}
        >
          <Ionicons name="heart-outline" size={22} color="#333" />
          <View style={styles.menuContent}>
            <Text style={styles.menuText}>Favorites</Text>
            <Text style={styles.menuSubtext}>Your saved products</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem} 
          onPress={() => navigation.navigate("Addresses")}
        >
          <Ionicons name="location-outline" size={22} color="#333" />
          <View style={styles.menuContent}>
            <Text style={styles.menuText}>Saved Addresses</Text>
            <Text style={styles.menuSubtext}>Manage delivery addresses</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
      </View>

      {/* Section: Support */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Support</Text>
        
        <TouchableOpacity 
          style={styles.menuItem} 
          onPress={() => navigation.navigate("HelpCenterScreen")}
        >
          <Ionicons name="help-circle-outline" size={22} color="#333" />
          <Text style={styles.menuText}>Help Center</Text>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem} 
          onPress={() => navigation.navigate("ChatWithUsScreen")}
        >
          <Ionicons name="chatbubble-outline" size={22} color="#333" />
          <Text style={styles.menuText}>Chat with Us</Text>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuItem} 
          onPress={() => navigation.navigate("SettingsScreen")}
        >
          <Ionicons name="settings-outline" size={22} color="#333" />
          <Text style={styles.menuText}>Settings</Text>
          <Ionicons name="chevron-forward" size={20} color="#ccc" />
        </TouchableOpacity>
      </View>

      {/* Logout Button */}
      <View style={styles.section}>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color="#fff" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Version Info */}
      <View style={styles.versionContainer}>
        <Text style={styles.versionText}>Version 1.0.0</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f8f8",
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 40,
    backgroundColor: "#fff",
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  profileImage: {
    width: 75,
    height: 75,
    borderRadius: 37.5,
    borderWidth: 2,
    borderColor: '#007bff',
  },
  avatarPlaceholder: {
    width: 75,
    height: 75,
    borderRadius: 37.5,
    backgroundColor: '#007bff',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#007bff',
  },
  avatarText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  editBtn: {
    marginTop: 10,
    backgroundColor: "#f0f0f0",
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignSelf: "flex-start",
    marginLeft: 20,
  },
  username: {
    marginTop: 30,
    marginLeft: 20,
    fontSize: 18,
    fontWeight: "600",
    color: '#333',
  },
  subtext: {
    marginTop: -1,
    marginLeft: 20,
    color: "#888",
    fontSize: 14,
  },
  section: {
    backgroundColor: "#fff",
    marginBottom: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 10,
    color: '#333',
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  menuContent: {
    flex: 1,
    marginLeft: 10,
  },
  menuText: {
    fontSize: 14,
    marginLeft: 10,
    fontWeight: "500",
    color: '#333',
  },
  menuSubtext: {
    fontSize: 12,
    color: "#888",
    marginLeft: 10,
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ff3b30",
    paddingVertical: 12,
    borderRadius: 10,
  },
  logoutText: {
    color: "#fff",
    fontSize: 16,
    marginLeft: 8,
    fontWeight: "600",
  },
  versionContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  versionText: {
    color: '#999',
    fontSize: 12,
  },
});