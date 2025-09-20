import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

import { useTheme } from '../../src/providers/ThemeProvider';
import { useAuth } from '../../src/providers/AuthProvider';
import { supabase } from '../../src/lib/supabase';
import { SearchBar } from '../../src/components/SearchBar';
import { VehicleCard } from '../../src/components/VehicleCard';
import { QuickActionCard } from '../../src/components/QuickActionCard';
import { LoadingSpinner } from '../../src/components/LoadingSpinner';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const quickActions = [
    {
      title: 'Rent Now',
      subtitle: 'Find your perfect ride',
      icon: 'car',
      color: colors.primary,
      onPress: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push('/vehicles');
      },
    },
    {
      title: 'My Bookings',
      subtitle: 'View your rentals',
      icon: 'calendar',
      color: colors.secondary,
      onPress: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push('/bookings');
      },
    },
    {
      title: 'Find Location',
      subtitle: 'Pickup points',
      icon: 'location',
      color: colors.accent,
      onPress: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push('/locations');
      },
    },
    {
      title: 'Support',
      subtitle: '24/7 assistance',
      icon: 'headset',
      color: colors.info,
      onPress: () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push('/support');
      },
    },
  ];

  const categories = [
    { name: 'Economy', icon: 'car', price: 25, color: '#3B82F6' },
    { name: 'SUV', icon: 'car-sport', price: 65, color: colors.primary },
    { name: 'Luxury', icon: 'diamond', price: 120, color: colors.secondary },
    { name: 'Electric', icon: 'flash', price: 85, color: colors.accent },
  ];

  useEffect(() => {
    fetchFeaturedVehicles();
  }, []);

  const fetchFeaturedVehicles = async () => {
    try {
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .eq('status', 'available')
        .eq('is_featured', true)
        .limit(6);

      if (error) throw error;
      setVehicles(data || []);
    } catch (error) {
      console.error('Error fetching vehicles:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchFeaturedVehicles();
    setRefreshing(false);
  };

  const handleCategoryPress = (category: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push(`/vehicles?category=${category.toLowerCase()}`);
  };

  const handleVehiclePress = (vehicleId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/vehicle/${vehicleId}`);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      {/* Hero Section */}
      <LinearGradient
        colors={[colors.primary, colors.secondary]}
        style={styles.heroSection}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Animated.View entering={FadeInUp.delay(200)} style={styles.heroContent}>
          <Text style={[styles.heroTitle, { color: colors.white }]}>
            Find Your Perfect{'\n'}
            <Text style={styles.heroTitleAccent}>Ride Today</Text>
          </Text>
          <Text style={[styles.heroSubtitle, { color: colors.white }]}>
            Discover premium vehicles for your Tanzania adventure with unbeatable prices and service.
          </Text>
        </Animated.View>
      </LinearGradient>

      {/* Search Bar */}
      <Animated.View entering={FadeInDown.delay(400)} style={styles.searchContainer}>
        <SearchBar
          placeholder="Search cars, brands, or locations..."
          onSearch={(query) => router.push(`/vehicles?search=${query}`)}
        />
      </Animated.View>

      {/* Quick Actions */}
      <Animated.View entering={FadeInDown.delay(600)} style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Actions</Text>
        <View style={styles.quickActionsGrid}>
          {quickActions.map((action, index) => (
            <QuickActionCard
              key={action.title}
              title={action.title}
              subtitle={action.subtitle}
              icon={action.icon}
              color={action.color}
              onPress={action.onPress}
              delay={index * 100}
            />
          ))}
        </View>
      </Animated.View>

      {/* Popular Categories */}
      <Animated.View entering={FadeInDown.delay(800)} style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Popular Categories</Text>
          <TouchableOpacity onPress={() => router.push('/vehicles')}>
            <Text style={[styles.seeAllText, { color: colors.primary }]}>See all →</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.categoriesGrid}>
          {categories.map((category, index) => (
            <Animated.View
              key={category.name}
              entering={FadeInDown.delay(900 + index * 100)}
            >
              <TouchableOpacity
                style={[styles.categoryCard, { backgroundColor: colors.surface }]}
                onPress={() => handleCategoryPress(category.name)}
                activeOpacity={0.8}
              >
                <View style={[styles.categoryIcon, { backgroundColor: category.color }]}>
                  <Ionicons name={category.icon as any} size={24} color={colors.white} />
                </View>
                <Text style={[styles.categoryName, { color: colors.text }]}>{category.name}</Text>
                <Text style={[styles.categoryPrice, { color: colors.textSecondary }]}>
                  From ${category.price}/day
                </Text>
              </TouchableOpacity>
            </Animated.View>
          ))}
        </View>
      </Animated.View>

      {/* Featured Vehicles */}
      <Animated.View entering={FadeInDown.delay(1000)} style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Featured Vehicles</Text>
          <TouchableOpacity onPress={() => router.push('/vehicles')}>
            <Text style={[styles.seeAllText, { color: colors.primary }]}>See all →</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <LoadingSpinner />
        ) : vehicles.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.surface }]}>
            <Ionicons name="car" size={48} color={colors.textSecondary} />
            <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
              No featured vehicles available
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.vehiclesContainer}
          >
            {vehicles.map((vehicle, index) => (
              <VehicleCard
                key={vehicle.id}
                vehicle={vehicle}
                onPress={() => handleVehiclePress(vehicle.id)}
                style={{ marginRight: 16 }}
                delay={index * 100}
              />
            ))}
          </ScrollView>
        )}
      </Animated.View>

      {/* Promo Banner */}
      <Animated.View entering={FadeInDown.delay(1200)} style={styles.section}>
        <LinearGradient
          colors={[colors.primary, colors.secondary]}
          style={styles.promoBanner}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Text style={[styles.promoTitle, { color: colors.white }]}>50% Off Your First Drive</Text>
          <Text style={[styles.promoSubtitle, { color: colors.white }]}>
            New to Aryeh Rentals? Get half off your first booking and experience premium vehicle rental!
          </Text>
          <TouchableOpacity
            style={[styles.promoButton, { backgroundColor: colors.white }]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push('/vehicles');
            }}
            activeOpacity={0.8}
          >
            <Text style={[styles.promoButtonText, { color: colors.primary }]}>Claim Offer</Text>
          </TouchableOpacity>
        </LinearGradient>
      </Animated.View>

      {/* Trust Indicators */}
      <Animated.View entering={FadeInDown.delay(1400)} style={[styles.section, styles.lastSection]}>
        <View style={styles.trustIndicators}>
          {[
            { icon: 'shield-checkmark', text: 'Fully Insured', desc: 'Complete coverage' },
            { icon: 'time', text: '24/7 Support', desc: 'Always here to help' },
            { icon: 'location', text: 'Free Pickup', desc: 'Convenient locations' },
          ].map((item, index) => (
            <Animated.View
              key={item.text}
              entering={FadeInDown.delay(1500 + index * 100)}
              style={styles.trustItem}
            >
              <View style={[styles.trustIcon, { backgroundColor: colors.primaryLight }]}>
                <Ionicons name={item.icon as any} size={24} color={colors.primary} />
              </View>
              <Text style={[styles.trustText, { color: colors.text }]}>{item.text}</Text>
              <Text style={[styles.trustDesc, { color: colors.textSecondary }]}>{item.desc}</Text>
            </Animated.View>
          ))}
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  heroSection: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 40,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  heroContent: {
    alignItems: 'center',
    textAlign: 'center',
  },
  heroTitle: {
    fontSize: 32,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
    lineHeight: 40,
    marginBottom: 16,
  },
  heroTitleAccent: {
    fontSize: 32,
    fontFamily: 'Inter-Bold',
  },
  heroSubtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 24,
    opacity: 0.9,
    maxWidth: width - 80,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginTop: -20,
    marginBottom: 20,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  lastSection: {
    marginBottom: 100,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
  },
  seeAllText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryCard: {
    width: (width - 60) / 2,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  categoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  categoryName: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 4,
  },
  categoryPrice: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  vehiclesContainer: {
    paddingLeft: 20,
  },
  emptyState: {
    padding: 40,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    marginTop: 16,
  },
  promoBanner: {
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  promoTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  promoSubtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    opacity: 0.9,
    marginBottom: 20,
    lineHeight: 24,
  },
  promoButton: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  promoButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  trustIndicators: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  trustItem: {
    alignItems: 'center',
    flex: 1,
  },
  trustIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  trustText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    textAlign: 'center',
    marginBottom: 4,
  },
  trustDesc: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
  },
});