import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useTheme } from '../../src/providers/ThemeProvider';
import { useAuth } from '../../src/providers/AuthProvider';
import { supabase } from '../../src/lib/supabase';
import { VehicleCard } from '../../src/components/VehicleCard';
import { LoadingSpinner } from '../../src/components/LoadingSpinner';
import { EmptyState } from '../../src/components/EmptyState';

export default function FavoritesScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (user) {
      fetchFavorites();
    }
  }, [user]);

  const fetchFavorites = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_favorites')
        .select(`
          id,
          created_at,
          vehicles (
            id,
            make,
            model,
            year,
            daily_rate,
            primary_image_url,
            passenger_capacity,
            fuel_type,
            status
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFavorites(data || []);
    } catch (error) {
      console.error('Error fetching favorites:', error);
      Alert.alert('Error', 'Failed to load favorites. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchFavorites();
    setRefreshing(false);
  };

  const handleVehiclePress = (vehicleId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/vehicle/${vehicleId}`);
  };

  const handleRemoveFavorite = async (favoriteId: string) => {
    try {
      const { error } = await supabase
        .from('user_favorites')
        .delete()
        .eq('id', favoriteId)
        .eq('user_id', user.id);

      if (error) throw error;

      setFavorites(prev => prev.filter(fav => fav.id !== favoriteId));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error('Error removing favorite:', error);
      Alert.alert('Error', 'Failed to remove favorite. Please try again.');
    }
  };

  const handleBrowseVehicles = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/vehicles');
  };

  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { backgroundColor: colors.primary }]}>
          <Text style={[styles.headerTitle, { color: colors.white }]}>Favorites</Text>
        </View>
        <EmptyState
          icon="log-in"
          title="Please sign in"
          subtitle="Sign in to view your favorite vehicles"
          actionText="Sign In"
          onAction={() => router.push('/auth/login')}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <Text style={[styles.headerTitle, { color: colors.white }]}>Favorites</Text>
        <Text style={[styles.headerSubtitle, { color: colors.white }]}>
          Your saved vehicles
        </Text>
      </View>

      {/* Content */}
      {loading ? (
        <LoadingSpinner />
      ) : favorites.length === 0 ? (
        <EmptyState
          icon="heart"
          title="No favorites yet"
          subtitle="Start browsing vehicles and save your favorites for quick access later"
          actionText="Browse Vehicles"
          onAction={handleBrowseVehicles}
        />
      ) : (
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
        >
          <Text style={[styles.countText, { color: colors.textSecondary }]}>
            {favorites.length} vehicle{favorites.length !== 1 ? 's' : ''} saved
          </Text>

          {favorites.map((favorite, index) => (
            <Animated.View key={favorite.id} entering={FadeInDown.delay(index * 100)}>
              <VehicleCard
                vehicle={favorite.vehicles}
                onPress={() => handleVehiclePress(favorite.vehicles.id)}
                onRemoveFavorite={() => handleRemoveFavorite(favorite.id)}
                showRemoveButton
                style={{ marginBottom: 16 }}
              />
            </Animated.View>
          ))}
          <View style={{ height: 100 }} />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    opacity: 0.9,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  countText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    marginBottom: 16,
  },
});