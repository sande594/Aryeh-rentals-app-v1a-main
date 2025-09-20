import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useTheme } from '../../src/providers/ThemeProvider';
import { useAuth } from '../../src/providers/AuthProvider';
import { supabase } from '../../src/lib/supabase';
import { ProfileCard } from '../../src/components/ProfileCard';
import { StatsCard } from '../../src/components/StatsCard';
import { MenuCard } from '../../src/components/MenuCard';
import { EmptyState } from '../../src/components/EmptyState';

export default function ProfileScreen() {
  const { colors } = useTheme();
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({
    totalBookings: 0,
    completedBookings: 0,
    totalSpent: 0,
  });
  const [loading, setLoading] = useState(true);

  const menuItems = [
    {
      icon: 'calendar',
      title: 'My Bookings',
      subtitle: 'View rental history',
      onPress: () => router.push('/bookings'),
    },
    {
      icon: 'heart',
      title: 'Favorites',
      subtitle: 'Saved vehicles',
      onPress: () => router.push('/favorites'),
    },
    {
      icon: 'location',
      title: 'Pickup Locations',
      subtitle: 'Find nearby locations',
      onPress: () => router.push('/locations'),
    },
    {
      icon: 'card',
      title: 'Payment Methods',
      subtitle: 'Manage payments',
      onPress: () => router.push('/payment-methods'),
    },
    {
      icon: 'notifications',
      title: 'Notifications',
      subtitle: 'Manage preferences',
      onPress: () => router.push('/notifications'),
    },
    {
      icon: 'help-circle',
      title: 'Help & Support',
      subtitle: 'Get assistance',
      onPress: () => router.push('/support'),
    },
    {
      icon: 'settings',
      title: 'Settings',
      subtitle: 'App preferences',
      onPress: () => router.push('/settings'),
    },
  ];

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchStats();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    if (!user) return;

    try {
      const { data: bookings } = await supabase
        .from('bookings')
        .select('id, status, total_amount')
        .eq('user_id', user.id);

      if (bookings) {
        setStats({
          totalBookings: bookings.length,
          completedBookings: bookings.filter(b => b.status === 'completed').length,
          totalSpent: bookings.reduce((sum, b) => sum + (b.total_amount || 0), 0),
        });
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  };

  const handleEditProfile = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/profile/edit');
  };

  const handleImagePicker = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera roll permissions to change your profile picture.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      // Handle image upload here
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { backgroundColor: colors.primary }]}>
          <Text style={[styles.headerTitle, { color: colors.white }]}>Profile</Text>
        </View>
        <EmptyState
          icon="log-in"
          title="Please sign in"
          subtitle="Sign in to access your profile and account settings"
          actionText="Sign In"
          onAction={() => router.push('/auth/login')}
        />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} showsVerticalScrollIndicator={false}>
      {/* Header with Profile */}
      <LinearGradient
        colors={[colors.primary, colors.secondary]}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Animated.View entering={FadeInDown.delay(200)} style={styles.profileSection}>
          <TouchableOpacity onPress={handleImagePicker} activeOpacity={0.8}>
            <View style={styles.avatarContainer}>
              {profile?.avatar_url ? (
                <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: colors.white }]}>
                  <Ionicons name="person" size={32} color={colors.primary} />
                </View>
              )}
              <View style={[styles.cameraIcon, { backgroundColor: colors.white }]}>
                <Ionicons name="camera" size={16} color={colors.primary} />
              </View>
            </View>
          </TouchableOpacity>

          <Text style={[styles.userName, { color: colors.white }]}>
            {profile?.full_name || 'Complete Your Profile'}
          </Text>
          <Text style={[styles.userEmail, { color: colors.white }]}>{user.email}</Text>

          <View style={styles.ratingContainer}>
            <Ionicons name="star" size={16} color="#FFD700" />
            <Text style={[styles.ratingText, { color: colors.white }]}>4.9 Customer Rating</Text>
          </View>

          <TouchableOpacity
            style={[styles.editButton, { backgroundColor: colors.white }]}
            onPress={handleEditProfile}
            activeOpacity={0.8}
          >
            <Ionicons name="pencil" size={16} color={colors.primary} />
            <Text style={[styles.editButtonText, { color: colors.primary }]}>Edit Profile</Text>
          </TouchableOpacity>
        </Animated.View>
      </LinearGradient>

      {/* Stats */}
      <Animated.View entering={FadeInDown.delay(400)} style={styles.statsContainer}>
        <StatsCard
          icon="car"
          value={stats.totalBookings.toString()}
          label="Total Bookings"
          color={colors.primary}
        />
        <StatsCard
          icon="checkmark-circle"
          value={stats.completedBookings.toString()}
          label="Completed"
          color={colors.success}
        />
        <StatsCard
          icon="card"
          value={`$${stats.totalSpent.toFixed(0)}`}
          label="Total Spent"
          color={colors.info}
        />
      </Animated.View>

      {/* Menu Items */}
      <View style={styles.menuContainer}>
        {menuItems.map((item, index) => (
          <Animated.View key={item.title} entering={FadeInDown.delay(600 + index * 100)}>
            <MenuCard
              icon={item.icon}
              title={item.title}
              subtitle={item.subtitle}
              onPress={item.onPress}
              style={{ marginBottom: 12 }}
            />
          </Animated.View>
        ))}

        {/* Sign Out */}
        <Animated.View entering={FadeInDown.delay(1200)}>
          <TouchableOpacity
            style={[styles.signOutButton, { backgroundColor: colors.error }]}
            onPress={handleSignOut}
            activeOpacity={0.8}
          >
            <Ionicons name="log-out" size={20} color={colors.white} />
            <Text style={[styles.signOutText, { color: colors.white }]}>Sign Out</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 40,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  profileSection: {
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userName: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    opacity: 0.9,
    marginBottom: 12,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  ratingText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    marginLeft: 6,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 8,
  },
  editButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: -20,
    marginBottom: 32,
    gap: 12,
  },
  menuContainer: {
    paddingHorizontal: 20,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    marginTop: 20,
    gap: 8,
  },
  signOutText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
});