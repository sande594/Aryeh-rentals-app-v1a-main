import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const supabaseUrl = 'https://cucvdunjgjhzlojoqbon.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN1Y3ZkdW5qZ2poemxvam9xYm9uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc3ODgwNzEsImV4cCI6MjA3MzM2NDA3MX0.q5FM8sUeUmCZC21UaUN_2Q9t_oPeNMouUu1OhOdusD0';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});