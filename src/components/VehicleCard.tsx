import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ViewStyle,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useTheme } from '../providers/ThemeProvider';
import { useAuth } from '../providers/AuthProvider';
import { supabase } from '../lib/supabase';

const { width } = Dimensions.get('window');
const cardWidth = width - 40;

interface VehicleCardProps {
  vehicle: any;
  onPress: () => void;
  onRemoveFavorite?: () => void;
  showRemoveButton?: boolean;
  style?: ViewStyle;
  delay?: number;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({
  vehicle,
  onPress,
  onRemoveFavorite,
  showRemoveButton = false,
  style,
  delay = 0,
}) => {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [isFavorited, setIsFavorited] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  const handleFavoritePress = async () => {
    if (!user) return;

    setFavoriteLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      if (isFavorited) {
        const { error } = await supabase
          .from('user_favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('vehicle_id', vehicle.id);

        if (error) throw error;
        setIsFavorited(false);
      } else {
        const { error } = await supabase
          .from('user_favorites')
          .insert({
            user_id: user.id,
            vehicle_id: vehicle.id,
          });

        if (error) throw error;
        setIsFavorited(true);
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error('Error toggling favorite:', error);
    } finally {
      setFavoriteLoading(false);
    }
  };

  const getImageUrl = () => {
    if (vehicle.primary_image_url && !vehicle.primary_image_url.includes('blob:')) {
      return vehicle.primary_image_url;
    }
    return `https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=400&h=300&fit=crop&crop=center`;
  };

  const getStatusColor = () => {
    switch (vehicle.status) {
      case 'available':
        return colors.success;
      case 'rented':
        return colors.warning;
      case 'maintenance':
        return colors.error;
      default:
        return colors.textSecondary;
    }
  };

  return (
    <Animated.View entering={FadeInDown.delay(delay)} style={[styles.container, style]}>
      <TouchableOpacity
        style={[styles.card, { backgroundColor: colors.surface }]}
        onPress={onPress}
        activeOpacity={0.9}
      >
        {/* Image */}
        <View style={styles.imageContainer}>
          <Image source={{ uri: getImageUrl() }} style={styles.image} />
          
          {/* Status Badge */}
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor() }]}>
            <Text style={[styles.statusText, { color: colors.white }]}>
              {vehicle.status === 'available' ? 'Available' : vehicle.status}
            </Text>
          </View>

          {/* Favorite Button */}
          <TouchableOpacity
            style={[styles.favoriteButton, { backgroundColor: colors.white }]}
            onPress={showRemoveButton ? onRemoveFavorite : handleFavoritePress}
            activeOpacity={0.8}
            disabled={favoriteLoading}
          >
            <Ionicons
              name={showRemoveButton ? 'trash' : isFavorited ? 'heart' : 'heart-outline'}
              size={20}
              color={showRemoveButton ? colors.error : isFavorited ? colors.error : colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.titleContainer}>
              <Text style={[styles.title, { color: colors.text }]}>
                {vehicle.make} {vehicle.model}
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {vehicle.year} • {vehicle.color}
              </Text>
            </View>
            <View style={styles.priceContainer}>
              <Text style={[styles.price, { color: colors.primary }]}>
                ${vehicle.daily_rate}
              </Text>
              <Text style={[styles.priceUnit, { color: colors.textSecondary }]}>
                /day
              </Text>
            </View>
          </View>

          {/* Features */}
          <View style={styles.features}>
            <View style={styles.feature}>
              <Ionicons name="people" size={16} color={colors.textSecondary} />
              <Text style={[styles.featureText, { color: colors.textSecondary }]}>
                {vehicle.passenger_capacity || vehicle.seats} seats
              </Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="speedometer" size={16} color={colors.textSecondary} />
              <Text style={[styles.featureText, { color: colors.textSecondary }]}>
                {vehicle.fuel_type}
              </Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="settings" size={16} color={colors.textSecondary} />
              <Text style={[styles.featureText, { color: colors.textSecondary }]}>
                {vehicle.transmission}
              </Text>
            </View>
          </View>

          {/* Rating */}
          {vehicle.average_rating > 0 && (
            <View style={styles.rating}>
              <Ionicons name="star" size={16} color="#FFD700" />
              <Text style={[styles.ratingText, { color: colors.text }]}>
                {vehicle.average_rating.toFixed(1)}
              </Text>
              <Text style={[styles.reviewsText, { color: colors.textSecondary }]}>
                ({vehicle.total_ratings || 0} reviews)
              </Text>
            </View>
          )}

          {/* Book Button */}
          <TouchableOpacity
            style={[styles.bookButton, { backgroundColor: colors.primary }]}
            onPress={onPress}
            activeOpacity={0.8}
          >
            <Text style={[styles.bookButtonText, { color: colors.white }]}>
              Book Now
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: cardWidth,
  },
  card: {
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },
  imageContainer: {
    position: 'relative',
    height: 200,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  statusBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Inter-SemiBold',
  },
  favoriteButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  content: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
  },
  priceUnit: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  features: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featureText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 4,
  },
  ratingText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  reviewsText: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  bookButton: {
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  bookButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
});