import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useTheme } from '../../src/providers/ThemeProvider';
import { useAuth } from '../../src/providers/AuthProvider';
import { supabase } from '../../src/lib/supabase';
import { LoadingSpinner } from '../../src/components/LoadingSpinner';

export default function BookingScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { vehicleId } = useLocalSearchParams();
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    startDate: '',
    endDate: '',
    pickupLocation: '',
    dropoffLocation: '',
    paymentMethod: '',
    phoneNumber: '',
    notes: '',
  });

  useEffect(() => {
    if (vehicleId) {
      fetchVehicle();
    }
  }, [vehicleId]);

  const fetchVehicle = async () => {
    try {
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .eq('id', vehicleId)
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

  const calculateDays = () => {
    if (!formData.startDate || !formData.endDate) return 0;
    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const totalDays = calculateDays();
  const totalAmount = totalDays * (vehicle?.daily_rate || 0);

  const handleSubmit = async () => {
    if (!user || !vehicle) return;

    setSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    try {
      // Create booking
      const { data: booking, error: bookingError } = await supabase
        .from('bookings')
        .insert({
          user_id: user.id,
          vehicle_id: vehicle.id,
          start_date: formData.startDate,
          end_date: formData.endDate,
          total_amount: totalAmount,
          pickup_location: formData.pickupLocation,
          dropoff_location: formData.dropoffLocation,
          notes: formData.notes,
          status: 'pending',
          payment_status: 'pending',
          payment_method: formData.paymentMethod,
        })
        .select()
        .single();

      if (bookingError) throw bookingError;

      // Create payment record
      const { error: paymentError } = await supabase
        .from('payments')
        .insert({
          booking_id: booking.id,
          amount: totalAmount,
          payment_method: formData.paymentMethod,
          status: 'pending',
        });

      if (paymentError) throw paymentError;

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.push(`/payment/${booking.id}`);
    } catch (error: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Booking Failed', error.message || 'Failed to create booking');
    } finally {
      setSubmitting(false);
    }
  };

  const nextStep = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCurrentStep(currentStep + 1);
  };

  const prevStep = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCurrentStep(currentStep - 1);
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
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

  const canProceedStep2 = formData.startDate && formData.endDate && totalDays > 0;
  const canProceedStep3 = canProceedStep2 && formData.pickupLocation && formData.dropoffLocation;
  const canSubmit = canProceedStep3 && formData.paymentMethod;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.primary }]}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Book Vehicle</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Progress Indicator */}
      <View style={[styles.progressContainer, { backgroundColor: colors.surface }]}>
        <Text style={[styles.progressText, { color: colors.textSecondary }]}>
          Step {currentStep} of 3
        </Text>
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { backgroundColor: colors.primary, width: `${(currentStep / 3) * 100}%` },
            ]}
          />
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Vehicle Summary */}
        <Animated.View entering={FadeInDown} style={[styles.vehicleSummary, { backgroundColor: colors.surface }]}>
          <Text style={[styles.vehicleName, { color: colors.text }]}>
            {vehicle.make} {vehicle.model}
          </Text>
          <Text style={[styles.vehicleDetails, { color: colors.textSecondary }]}>
            {vehicle.year} • {vehicle.color}
          </Text>
          <Text style={[styles.vehiclePrice, { color: colors.primary }]}>
            ${vehicle.daily_rate}/day
          </Text>
        </Animated.View>

        {/* Step Content */}
        {currentStep === 1 && (
          <Animated.View entering={FadeInDown.delay(200)} style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Ionicons name="calendar" size={24} color={colors.primary} />
              <Text style={[styles.stepTitle, { color: colors.text }]}>Select Dates</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.text }]}>Pickup Date</Text>
              <TextInput
                style={[styles.dateInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textSecondary}
                value={formData.startDate}
                onChangeText={(text) => setFormData({ ...formData, startDate: text })}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.text }]}>Return Date</Text>
              <TextInput
                style={[styles.dateInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textSecondary}
                value={formData.endDate}
                onChangeText={(text) => setFormData({ ...formData, endDate: text })}
              />
            </View>

            {totalDays > 0 && (
              <View style={[styles.summaryCard, { backgroundColor: colors.primaryLight }]}>
                <Text style={[styles.summaryText, { color: colors.primary }]}>
                  Duration: {totalDays} day{totalDays > 1 ? 's' : ''}
                </Text>
                <Text style={[styles.summaryPrice, { color: colors.primary }]}>
                  Total: ${totalAmount}
                </Text>
              </View>
            )}
          </Animated.View>
        )}

        {currentStep === 2 && (
          <Animated.View entering={FadeInDown.delay(200)} style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Ionicons name="location" size={24} color={colors.primary} />
              <Text style={[styles.stepTitle, { color: colors.text }]}>Pickup & Dropoff</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.text }]}>Pickup Location</Text>
              <TextInput
                style={[styles.textInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="Enter pickup address"
                placeholderTextColor={colors.textSecondary}
                value={formData.pickupLocation}
                onChangeText={(text) => setFormData({ ...formData, pickupLocation: text })}
                multiline
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.text }]}>Dropoff Location</Text>
              <TextInput
                style={[styles.textInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="Enter dropoff address"
                placeholderTextColor={colors.textSecondary}
                value={formData.dropoffLocation}
                onChangeText={(text) => setFormData({ ...formData, dropoffLocation: text })}
                multiline
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: colors.text }]}>Additional Notes (Optional)</Text>
              <TextInput
                style={[styles.textAreaInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                placeholder="Any special requests..."
                placeholderTextColor={colors.textSecondary}
                value={formData.notes}
                onChangeText={(text) => setFormData({ ...formData, notes: text })}
                multiline
                numberOfLines={3}
              />
            </View>
          </Animated.View>
        )}

        {currentStep === 3 && (
          <Animated.View entering={FadeInDown.delay(200)} style={styles.stepContainer}>
            <View style={styles.stepHeader}>
              <Ionicons name="card" size={24} color={colors.primary} />
              <Text style={[styles.stepTitle, { color: colors.text }]}>Payment Method</Text>
            </View>

            <View style={styles.paymentMethods}>
              {[
                { key: 'mpesa', label: 'M-Pesa', icon: 'phone-portrait' },
                { key: 'tigo_pesa', label: 'Tigo Pesa', icon: 'phone-portrait' },
                { key: 'airtel_money', label: 'Airtel Money', icon: 'phone-portrait' },
                { key: 'cash', label: 'Cash on Pickup', icon: 'cash' },
              ].map((method) => (
                <TouchableOpacity
                  key={method.key}
                  style={[
                    styles.paymentMethod,
                    {
                      backgroundColor: formData.paymentMethod === method.key ? colors.primaryLight : colors.background,
                      borderColor: formData.paymentMethod === method.key ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setFormData({ ...formData, paymentMethod: method.key });
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name={method.icon as any}
                    size={24}
                    color={formData.paymentMethod === method.key ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.paymentMethodText,
                      {
                        color: formData.paymentMethod === method.key ? colors.primary : colors.text,
                      },
                    ]}
                  >
                    {method.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {['mpesa', 'tigo_pesa', 'airtel_money'].includes(formData.paymentMethod) && (
              <View style={styles.inputGroup}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>Phone Number</Text>
                <TextInput
                  style={[styles.textInput, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
                  placeholder="+255 XXX XXX XXX"
                  placeholderTextColor={colors.textSecondary}
                  value={formData.phoneNumber}
                  onChangeText={(text) => setFormData({ ...formData, phoneNumber: text })}
                  keyboardType="phone-pad"
                />
              </View>
            )}

            {/* Booking Summary */}
            <View style={[styles.bookingSummary, { backgroundColor: colors.surface }]}>
              <Text style={[styles.summaryTitle, { color: colors.text }]}>Booking Summary</Text>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Daily Rate:</Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>${vehicle.daily_rate}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Duration:</Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>
                  {totalDays} day{totalDays > 1 ? 's' : ''}
                </Text>
              </View>
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={[styles.totalLabel, { color: colors.text }]}>Total Amount:</Text>
                <Text style={[styles.totalValue, { color: colors.primary }]}>${totalAmount}</Text>
              </View>
            </View>
          </Animated.View>
        )}
      </ScrollView>

      {/* Bottom Actions */}
      <View style={[styles.bottomActions, { backgroundColor: colors.surface }]}>
        <View style={styles.actionButtons}>
          {currentStep > 1 && (
            <TouchableOpacity
              style={[styles.backActionButton, { backgroundColor: colors.background, borderColor: colors.border }]}
              onPress={prevStep}
              activeOpacity={0.8}
            >
              <Text style={[styles.backButtonText, { color: colors.text }]}>Back</Text>
            </TouchableOpacity>
          )}

          {currentStep < 3 ? (
            <TouchableOpacity
              style={[
                styles.nextButton,
                {
                  backgroundColor:
                    (currentStep === 1 && canProceedStep2) || (currentStep === 2 && canProceedStep3)
                      ? colors.primary
                      : colors.textSecondary,
                  flex: currentStep === 1 ? 1 : 2,
                },
              ]}
              onPress={nextStep}
              disabled={
                (currentStep === 1 && !canProceedStep2) || (currentStep === 2 && !canProceedStep3)
              }
              activeOpacity={0.8}
            >
              <Text style={[styles.nextButtonText, { color: colors.white }]}>Continue</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.submitButton,
                {
                  backgroundColor: canSubmit ? colors.primary : colors.textSecondary,
                  flex: 2,
                },
              ]}
              onPress={handleSubmit}
              disabled={!canSubmit || submitting}
              activeOpacity={0.8}
            >
              {submitting ? (
                <LoadingSpinner size="small" />
              ) : (
                <Text style={[styles.submitButtonText, { color: colors.white }]}>
                  Book Now - ${totalAmount}
                </Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    color: 'white',
  },
  placeholder: {
    width: 40,
  },
  progressContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  progressText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    marginBottom: 8,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E0E0E0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  vehicleSummary: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  vehicleName: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  vehicleDetails: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    marginBottom: 8,
  },
  vehiclePrice: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  stepContainer: {
    marginBottom: 20,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  stepTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 8,
  },
  dateInput: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  textInput: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    minHeight: 48,
  },
  textAreaInput: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  summaryCard: {
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  summaryPrice: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  paymentMethods: {
    gap: 12,
    marginBottom: 20,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    gap: 16,
  },
  paymentMethodText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  bookingSummary: {
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  summaryTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  summaryValue: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    paddingTop: 12,
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  totalValue: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  bottomActions: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingBottom: 40,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  backActionButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  backButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  nextButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  nextButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  submitButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  submitButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
  },
  errorText: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    textAlign: 'center',
  },
});