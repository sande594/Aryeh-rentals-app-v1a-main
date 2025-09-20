import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Modal from 'react-native-modal';
import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';

import { useTheme } from '../providers/ThemeProvider';

interface FilterModalProps {
  visible: boolean;
  onClose: () => void;
  filters: any;
  onApply: (filters: any) => void;
}

export const FilterModal: React.FC<FilterModalProps> = ({
  visible,
  onClose,
  filters,
  onApply,
}) => {
  const { colors } = useTheme();
  const [localFilters, setLocalFilters] = useState(filters);

  const categories = [
    { key: 'all', label: 'All Categories' },
    { key: 'Economy', label: 'Economy' },
    { key: 'Compact', label: 'Compact' },
    { key: 'Mid-Size', label: 'Mid-Size' },
    { key: 'SUV', label: 'SUV' },
    { key: 'Luxury', label: 'Luxury' },
    { key: 'Van', label: 'Van' },
  ];

  const fuelTypes = [
    { key: 'all', label: 'All Fuel Types' },
    { key: 'Gasoline', label: 'Gasoline' },
    { key: 'Diesel', label: 'Diesel' },
    { key: 'Hybrid', label: 'Hybrid' },
    { key: 'Electric', label: 'Electric' },
  ];

  const transmissions = [
    { key: 'all', label: 'All Transmissions' },
    { key: 'Automatic', label: 'Automatic' },
    { key: 'Manual', label: 'Manual' },
    { key: 'CVT', label: 'CVT' },
  ];

  const handleApply = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onApply(localFilters);
  };

  const handleReset = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const resetFilters = {
      category: 'all',
      priceRange: [0, 500],
      fuelType: 'all',
      transmission: 'all',
      seats: 'all',
    };
    setLocalFilters(resetFilters);
  };

  const renderFilterSection = (title: string, options: any[], selectedKey: string, onSelect: (key: string) => void) => (
    <View style={styles.filterSection}>
      <Text style={[styles.filterTitle, { color: colors.text }]}>{title}</Text>
      <View style={styles.optionsContainer}>
        {options.map((option) => (
          <TouchableOpacity
            key={option.key}
            style={[
              styles.optionButton,
              {
                backgroundColor: selectedKey === option.key ? colors.primary : colors.surface,
                borderColor: selectedKey === option.key ? colors.primary : colors.border,
              },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onSelect(option.key);
            }}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.optionText,
                {
                  color: selectedKey === option.key ? colors.white : colors.text,
                },
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <Modal
      isVisible={visible}
      onBackdropPress={onClose}
      style={styles.modal}
      animationIn="slideInUp"
      animationOut="slideOutDown"
      backdropOpacity={0.5}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Filters</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Category Filter */}
          {renderFilterSection(
            'Category',
            categories,
            localFilters.category,
            (key) => setLocalFilters({ ...localFilters, category: key })
          )}

          {/* Price Range */}
          <View style={styles.filterSection}>
            <Text style={[styles.filterTitle, { color: colors.text }]}>
              Price Range: ${localFilters.priceRange[0]} - ${localFilters.priceRange[1]}
            </Text>
            <View style={styles.sliderContainer}>
              <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={500}
                value={localFilters.priceRange[1]}
                onValueChange={(value) =>
                  setLocalFilters({
                    ...localFilters,
                    priceRange: [localFilters.priceRange[0], Math.round(value)],
                  })
                }
                minimumTrackTintColor={colors.primary}
                maximumTrackTintColor={colors.border}
                thumbStyle={{ backgroundColor: colors.primary }}
              />
            </View>
          </View>

          {/* Fuel Type Filter */}
          {renderFilterSection(
            'Fuel Type',
            fuelTypes,
            localFilters.fuelType,
            (key) => setLocalFilters({ ...localFilters, fuelType: key })
          )}

          {/* Transmission Filter */}
          {renderFilterSection(
            'Transmission',
            transmissions,
            localFilters.transmission,
            (key) => setLocalFilters({ ...localFilters, transmission: key })
          )}
        </ScrollView>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.resetButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={handleReset}
            activeOpacity={0.8}
          >
            <Text style={[styles.resetButtonText, { color: colors.text }]}>Reset</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.applyButton, { backgroundColor: colors.primary }]}
            onPress={handleApply}
            activeOpacity={0.8}
          >
            <Text style={[styles.applyButtonText, { color: colors.white }]}>Apply Filters</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modal: {
    justifyContent: 'flex-end',
    margin: 0,
  },
  container: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  filterSection: {
    marginBottom: 32,
  },
  filterTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 16,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  optionText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  sliderContainer: {
    paddingHorizontal: 8,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  actions: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
  },
  resetButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  resetButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  applyButton: {
    flex: 2,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  applyButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
});