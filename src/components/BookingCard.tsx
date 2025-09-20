import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { useTheme } from '../providers/ThemeProvider';

interface BookingCardProps {
  booking: any;
  onPress: () => void;
  style?: ViewStyle;
}

export const BookingCard: React.FC<BookingCardProps> = ({
  booking,
  onPress,
  style,
}) => {
  const { colors } = useTheme();

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getStatusColor = () => {
    switch (booking.status) {
      case 'confirmed':
        return colors.success;
      case 'pending':
        return colors.warning;
      case 'completed':
        return colors.info;
      case 'cancelled':
        return colors.error;
      default:
        return colors.textSecondary;
    }
  };

  const getStatusIcon = () => {
    switch (booking.status) {
      case 'confirmed':
        return 'checkmark-circle';
      case 'pending':
        return 'time';
      case 'completed':
        return 'checkmark-done-circle';
      case 'cancelled':
        return 'close-circle';
      default:
        return 'help-circle';
    }
  };

  const getImageUrl = () => {
    if (booking.vehicles?.primary_image_url && !booking.vehicles.primary_image_url.includes('blob:')) {
      return booking.vehicles.primary_image_url;
    }
    return `https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=400&h=300&fit=crop&crop=center`;
  };

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: colors.surface }, style]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <View style={styles.content}>
        {/* Vehicle Image */}
        <View style={styles.imageContainer}>
          <Image source={{ uri: getImageUrl() }} style={styles.image} />
        </View>

        {/* Booking Details */}
        <View style={styles.details}>
          <View style={styles.header}>
            <Text style={[styles.vehicleName, { color: colors.text }]}>
              {booking.vehicles?.make} {booking.vehicles?.model}
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor() }]}>
              <Ionicons name={getStatusIcon() as any} size={12} color={colors.white} />
              <Text style={[styles.statusText, { color: colors.white }]}>
                {booking.status}
              </Text>
            </View>
          </View>

          <View style={styles.info}>
            <View style={styles.infoRow}>
              <Ionicons name="calendar" size={16} color={colors.textSecondary} />
              <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                {formatDate(booking.start_date)} - {formatDate(booking.end_date)}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Ionicons name="location" size={16} color={colors.textSecondary} />
              <Text style={[styles.infoText, { color: colors.textSecondary }]} numberOfLines={1}>
                {booking.pickup_location}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Ionicons name="card" size={16} color={colors.textSecondary} />
              <Text style={[styles.priceText, { color: colors.primary }]}>
                ${booking.total_amount}
              </Text>
              <View style={[styles.paymentBadge, { 
                backgroundColor: booking.payment_status === 'paid' ? colors.success : colors.warning 
              }]}>
                <Text style={[styles.paymentText, { color: colors.white }]}>
                  {booking.payment_status}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  content: {
    flexDirection: 'row',
    padding: 16,
  },
  imageContainer: {
    width: 80,
    height: 60,
    borderRadius: 12,
    overflow: 'hidden',
    marginRight: 16,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  details: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  vehicleName: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 10,
    fontFamily: 'Inter-SemiBold',
    textTransform: 'capitalize',
  },
  info: {
    gap: 6,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    flex: 1,
  },
  priceText: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
  },
  paymentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  paymentText: {
    fontSize: 10,
    fontFamily: 'Inter-SemiBold',
    textTransform: 'capitalize',
  },
});