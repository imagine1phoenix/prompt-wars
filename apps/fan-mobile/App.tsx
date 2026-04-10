import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

export default function App() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const formValid = useMemo(() => {
    return email.trim().length > 3 && password.trim().length >= 6;
  }, [email, password]);

  const onSignIn = () => {
    if (!formValid) {
      Alert.alert('Sign in failed', 'Enter a valid email and password.');
      return;
    }
    Alert.alert('Signed in', 'Next: route by user role to fan home or ops access.');
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.bgOrbTop} />
      <View style={styles.bgOrbBottom} />

      <View style={styles.container}>
        <Text style={styles.badge}>Fan Mobile</Text>
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.subtitle}>Sign in to access tickets, navigation, and ordering.</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            placeholderTextColor="#7a7f8a"
          />

          <View style={styles.passwordRow}>
            <Text style={styles.label}>Password</Text>
            <Pressable onPress={() => setShowPassword((current) => !current)}>
              <Text style={styles.toggleText}>{showPassword ? 'Hide' : 'Show'}</Text>
            </Pressable>
          </View>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="At least 6 characters"
            secureTextEntry={!showPassword}
            placeholderTextColor="#7a7f8a"
          />

          <Pressable
            style={[styles.primaryButton, !formValid && styles.primaryButtonDisabled]}
            onPress={onSignIn}
          >
            <Text style={styles.primaryButtonText}>Sign In</Text>
          </Pressable>

          <View style={styles.rowButtons}>
            <Pressable style={styles.ghostButton} onPress={() => Alert.alert('Google Sign In')}>
              <Text style={styles.ghostButtonText}>Google</Text>
            </Pressable>
            <Pressable style={styles.ghostButton} onPress={() => Alert.alert('Apple Sign In')}>
              <Text style={styles.ghostButtonText}>Apple</Text>
            </Pressable>
          </View>

          <View style={styles.linksRow}>
            <Pressable onPress={() => Alert.alert('Reset password flow')}>
              <Text style={styles.linkText}>Forgot password?</Text>
            </Pressable>
            <Pressable onPress={() => Alert.alert('Create account flow')}>
              <Text style={styles.linkText}>Create account</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <StatusBar style="dark" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f9f7f2',
  },
  bgOrbTop: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: '#dce8ff',
    top: -90,
    right: -60,
  },
  bgOrbBottom: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: '#ffe8cc',
    bottom: -80,
    left: -40,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  badge: {
    alignSelf: 'flex-start',
    color: '#0f172a',
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  title: {
    marginTop: 18,
    fontSize: 34,
    fontWeight: '800',
    color: '#111827',
  },
  subtitle: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: '#374151',
    maxWidth: 320,
  },
  card: {
    marginTop: 22,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#0f172a',
    shadowOpacity: 0.07,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    color: '#0f172a',
    marginBottom: 12,
    backgroundColor: '#fafafa',
  },
  passwordRow: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleText: {
    color: '#0d9488',
    fontSize: 13,
    fontWeight: '700',
  },
  primaryButton: {
    marginTop: 6,
    backgroundColor: '#0f766e',
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButtonDisabled: {
    opacity: 0.55,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  rowButtons: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 10,
  },
  ghostButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  ghostButtonText: {
    color: '#0f172a',
    fontSize: 14,
    fontWeight: '700',
  },
  linksRow: {
    marginTop: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  linkText: {
    color: '#0369a1',
    fontSize: 13,
    fontWeight: '700',
  },
});
