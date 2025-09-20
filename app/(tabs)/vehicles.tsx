import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useTheme } from '../../src/providers/ThemeProvider';
import { supabase } from '../../src/lib/supabase';
import { SearchBar } from '../../src/components/SearchBar';
import { VehicleCard } from '../../src/components/VehicleCard';
import { FilterModal } from '../../src/components/FilterModal';
import { LoadingSpinner } from '../../src/components/LoadingSpinner';
import { EmptyState } from '../../src/components/EmptyState';

export default function VehiclesScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState(params.search as string || '');
  const [filters, setFilters] = useState({
    category: params.category as string || 'all',
    priceRange: [0, 500],
    fuelType: 'all',
    transmission: 'all',
    seats: 'all',
  });

  useEffect(() => {
    fetchVehicles();
  }, [filters, searchQuery]);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('vehicles')
        .select('*')
        .eq('status', 'available')
        .eq('is_active', true);

      // Apply filters
      if (searchQuery) {
        query = query.or(`make.ilike.%${searchQuery}%,model.ilike.%${searchQuery}%`);
      }

      if (filters.category !== 'all') {
        query = query.eq('category', filters.category);
      }

      if (filters.fuelType !== 'all') {
        query = query.eq('fuel_type', filters.fuelType);
      }

      if (filters.transmission !== 'all') {
        query = query.eq('transmission', filters.transmission);
      }

      if (filters.seats !== 'all') {
        query = query.eq('seats', parseInt(filters.seats));
      }

      query = query
        .gte('daily_rate', filters.priceRange[0])
        .lte('daily_rate', filters.priceRange[1])
        .order('daily_rate', { ascending: true });

      const { data, error } = await query;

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
    await fetchVehicles();
    setRefreshing(false);
  };

  const handleVehiclePress = (vehicleId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/vehicle/${vehicleId}`);
  };

  const handleFilterPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowFilters(true);
  };

  const applyFilters = (newFilters: any) => {
    setFilters(newFilters);
    setShowFilters(false);
  };

  const renderVehicle = ({ item, index }: { item: any; index: number }) => (
    <Animated.View entering={FadeInDown.delay(index * 100)}>
      <VehicleCard
        vehicle={item}
        onPress={() => handleVehiclePress(item.id)}
        style={{ marginBottom: 16 }}
      />
    </Animated.View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <Text style={[styles.headerTitle, { color: colors.white }]}>Explore Our Fleet</Text>
        <Text style={[styles.headerSubtitle, { color: colors.white }]}>
          Choose from 500+ premium vehicles
        </Text>
      </View>

      {/* Search and Filters */}
      <View style={styles.searchSection}>
        <SearchBar
          placeholder="Search vehicles..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSearch={fetchVehicles}
        />
        <TouchableOpacity
          style={[styles.filterButton, { backgroundColor: colors.surface }]}
          onPress={handleFilterPress}
          activeOpacity={0.8}
        >
          <Ionicons name="options" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Results */}
      <View style={styles.resultsSection}>
        <Text style={[styles.resultsText, { color: colors.textSecondary }]}>
          {vehicles.length} vehicles found
        </Text>
      </View>

      {/* Vehicle List */}
      {loading ? (
        <LoadingSpinner />
      ) : vehicles.length === 0 ? (
        <EmptyState
          icon="car"
          title="No vehicles found"
          subtitle="Try adjusting your search criteria"
        />
      ) : (
        <FlatList
          data={vehicles}
          renderItem={renderVehicle}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
          }
        />
      )}

      {/* Filter Modal */}
      <FilterModal
        visible={showFilters}
        onClose={() => setShowFilters(false)}
        filters={filters}
        onApply={applyFilters}
      />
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
    paddingBottom: 30,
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
  searchSection: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: -15,
    marginBottom: 20,
    alignItems: 'center',
    gap: 12,
  },
  filterButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  resultsSection: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  resultsText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
});