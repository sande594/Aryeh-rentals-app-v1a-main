import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

import { useTheme } from '../../src/providers/ThemeProvider';
import { useAuth } from '../../src/providers/AuthProvider';
import { supabase } from '../../src/lib/supabase';
import { LoadingSpinner } from '../../src/components/LoadingSpinner';

const { width, height } = Dimensions.get('window');

export default function VehicleDetailScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { id } = useLocalSearchParams();
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFavorited, setIsFavorited] = useState(false);

  useEffect(() => {
    if (id) {
      fetchVehicle();
      checkFavoriteStatus();
    }
  }, [id]);

  const fetchVehicle = async () => {
    try {
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      setVehicle(data);
    } catch (error) {
      console.error('Error fetching vehicle:', error);
      Alert.alert('Error', 'Failed to load vehicle details');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const checkFavoriteStatus = async () => {
    if (!user) return;

    try {
      const { data } = await supabase
        .from('user_favorites')
        .select('id')
        .eq('user_id', user.id)
        .eq('vehicle_id', id)
        .single();

      setIsFavorited(!!data);
    } catch (error) {
      // Not favorited
    }
  };

  const handleFavoritePress = async () => {
    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to save favorites');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      if (isFavorited) {
        await supabase
          .from('user_favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('vehicle_id', id);
        setIsFavorited(false);
      } else {
        await supabase
          .from('user_favorites')
          .insert({
            user_id: user.id,
            vehicle_id: id,
          });
        setIsFavorited(true);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  const handleBookNow = () => {
    if (!user) {
      Alert.alert('Sign In Required', 'Please sign in to book a vehicle');
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    router.push(`/booking/${id}`);
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const getImageUrl = () => {
    if (vehicle?.primary_image_url && !vehicle.primary_image_url.includes('blob:')) {
      return vehicle.primary_image_url;
    }
    return `https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800&h=600&fit=crop&crop=center`;
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <LoadingSpinner />
      </View>
    );
  }

  if (!vehicle) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.errorText, { color: colors.error }]}>Vehicle not found</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Hero Image */}
        <Animated.View entering={FadeInUp} style={styles.imageContainer}>
          <Image source={{ uri: getImageUrl() }} style={styles.heroImage} />
          
          {/* Overlay Controls */}
          <LinearGradient
            colors={['rgba(0,0,0,0.3)', 'transparent']}
            style={styles.imageOverlay}
          >
            <View style={styles.topControls}>
              <TouchableOpacity
                style={[styles.controlButton, { backgroundColor: colors.white }]}
                onPress={handleBack}
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-back" size={24} color={colors.text} />
              </TouchableOpacity>
              
              <View style={styles.rightControls}>
                <TouchableOpacity
                  style={[styles.controlButton, { backgroundColor: colors.white }]}
                  onPress={handleFavoritePress}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={isFavorited ? 'heart' : 'heart-outline'}
                    size={24}
                    color={isFavorited ? colors.error : colors.textSecondary}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.controlButton, { backgroundColor: colors.white }]}
                  activeOpacity={0.8}
                >
                  <Ionicons name="share" size={24} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            </View>
          </LinearGradient>

          {/* Status Badge */}
          <View style={[styles.statusBadge, { 
            backgroundColor: vehicle.status === 'available' ? colors.success : colors.warning 
          }]}>
            <Text style={[styles.statusText, { color: colors.white }]}>
              {vehicle.status === 'available' ? 'Available' : vehicle.status}
            </Text>
          </View>
        </Animated.View>

        {/* Content */}
        <Animated.View entering={FadeInDown.delay(200)} style={styles.content}>
          {/* Vehicle Info */}
          <View style={styles.vehicleInfo}>
            <View style={styles.titleSection}>
              <Text style={[styles.vehicleTitle, { color: colors.text }]}>
                {vehicle.make} {vehicle.model}
              </Text>
              <Text style={[styles.vehicleSubtitle, { color: colors.textSecondary }]}>
                {vehicle.year} • {vehicle.color}
              </Text>
              <View style={styles.rating}>
                <Ionicons name="star" size={16} color="#FFD700" />
                <Text style={[styles.ratingText, { color: colors.text }]}>
                  {vehicle.average_rating?.toFixed(1) || '4.8'}
                </Text>
                <Text style={[styles.reviewsText, { color: colors.textSecondary }]}>
                  ({vehicle.total_ratings || 124} reviews)
                </Text>
              </View>
            </View>
            
            <View style={styles.priceSection}>
              <Text style={[styles.price, { color: colors.primary }]}>
                ${vehicle.daily_rate}
              </Text>
              <Text style={[styles.priceUnit, { color: colors.textSecondary }]}>
                per day
              </Text>
            </View>
          </View>

          {/* Specifications */}
          <View style={[styles.specsContainer, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Specifications</Text>
            <View style={styles.specsGrid}>
              {[
                { icon: 'people', label: 'Passengers', value: `${vehicle.passenger_capacity || vehicle.seats} seats` },
                { icon: 'speedometer', label: 'Fuel Type', value: vehicle.fuel_type },
                { icon: 'settings', label: 'Transmission', value: vehicle.transmission },
                { icon: 'car', label: 'License', value: vehicle.license_plate },
              ].map((spec, index) => (
                <Animated.View
                  key={spec.label}
                  entering={FadeInDown.delay(400 + index * 100)}
                  style={styles.specItem}
                >
                  <View style={[styles.specIcon, { backgroundColor: colors.primaryLight }]}>
                    <Ionicons name={spec.icon as any} size={20} color={colors.primary} />
                  </View>
                  <Text style={[styles.specLabel, { color: colors.textSecondary }]}>{spec.label}</Text>
                  <Text style={[styles.specValue, { color: colors.text }]}>{spec.value}</Text>
                </Animated.View>
              ))}
            </View>
          </View>

          {/* Features */}
          {vehicle.features && vehicle.features.length > 0 && (
            <Animated.View entering={FadeInDown.delay(600)} style={[styles.featuresContainer, { backgroundColor: colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Features & Amenities</Text>
              <View style={styles.featuresGrid}>
                {vehicle.features.map((feature: string, index: number) => (
                  <View key={index} style={[styles.featureTag, { backgroundColor: colors.primaryLight }]}>
                    <Text style={[styles.featureText, { color: colors.primary }]}>{feature}</Text>
                  </View>
                ))}
              </View>
            </Animated.View>
          )}

          {/* Rental Information */}
          <Animated.View entering={FadeInDown.delay(800)} style={[styles.rentalInfo, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Rental Information</Text>
            <View style={styles.infoList}>
              {[
                { icon: 'shield-checkmark', title: 'Fully Insured', desc: 'Comprehensive coverage included' },
                { icon: 'location', title: 'Free Pickup', desc: 'Within city limits' },
                { icon: 'calendar', title: 'Flexible Booking', desc: 'Minimum 1 day rental' },
              ].map((item, index) => (
                <View key={item.title} style={styles.infoItem}>
                  <View style={[styles.infoIcon, { backgroundColor: colors.success + '20' }]}>
                    <Ionicons name={item.icon as any} size={20} color={colors.success} />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={[styles.infoTitle, { color: colors.text }]}>{item.title}</Text>
                    <Text style={[styles.infoDesc, { color: colors.textSecondary }]}>{item.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </Animated.View>
        </Animated.View>
      </ScrollView>

      {/* Book Now Button */}
      <Animated.View entering={FadeInUp.delay(1000)} style={styles.bookingSection}>
        <LinearGradient
          colors={[colors.background, 'transparent']}
          style={styles.bookingGradient}
        />
        <View style={[styles.bookingContainer, { backgroundColor: colors.background }]}>
          <TouchableOpacity
            style={[
              styles.bookButton,
              {
                backgroundColor: vehicle.status === 'available' ? colors.primary : colors.textSecondary,
              },
            ]}
            onPress={handleBookNow}
            disabled={vehicle.status !== 'available'}
            activeOpacity={0.8}
          >
            <Text style={[styles.bookButtonText, { color: colors.white }]}>
              {vehicle.status === 'available' 
                ? `Book Now - $${vehicle.daily_rate}/day` 
                : 'Unavailable'
              }
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  imageContainer: {
    position: 'relative',
    height: height * 0.4,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  imageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
  },
  rightControls: {
    flexDirection: 'row',
    gap: 12,
  },
  controlButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  statusBadge: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    textTransform: 'capitalize',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  vehicleInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 32,
  },
  titleSection: {
    flex: 1,
  },
  vehicleTitle: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  vehicleSubtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    marginBottom: 8,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  reviewsText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  priceSection: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: 32,
    fontFamily: 'Inter-Bold',
  },
  priceUnit: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  specsContainer: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    marginBottom: 16,
  },
  specsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  specItem: {
    width: (width - 80) / 2,
    alignItems: 'center',
    marginBottom: 20,
  },
  specIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  specLabel: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    marginBottom: 4,
  },
  specValue: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    textAlign: 'center',
  },
  featuresContainer: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  featureTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  featureText: {
    fontSize: 12,
    fontFamily: 'Inter-SemiBold',
  },
  rentalInfo: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  infoList: {
    gap: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  infoDesc: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  bookingSection: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  bookingGradient: {
    height: 40,
  },
  bookingContainer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 40,
  },
  bookButton: {
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  bookButtonText: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  errorText: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    textAlign: 'center',
  },
});