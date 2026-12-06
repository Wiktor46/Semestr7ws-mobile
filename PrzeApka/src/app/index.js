import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/auth';

export default function IndexScreen() {
  const { user, logout } = useAuth();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>PrzeApka</Text>
      <Text style={styles.subtitle}>
        Mapa i lista polskich przemienników krótkofalarskich
      </Text>

      {user ? (
        <View style={styles.userBox}>
          <Text style={styles.userCallsign}>Zalogowano: {user.callsign}</Text>
          <Text style={styles.userDetails}>
            {user.firstName} {user.lastName} · {user.qth}
          </Text>
          <Pressable style={styles.logoutButton} onPress={logout}>
            <Text style={styles.logoutButtonText}>Wyloguj się</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          style={styles.loginButton}
          onPress={() => router.push('/login')}
        >
          <Text style={styles.loginButtonText}>Zaloguj się</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  subtitle: {
    fontSize: 15,
    color: '#4b5563',
    textAlign: 'center',
    marginBottom: 8,
  },
  loginButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  loginButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  userBox: {
    alignItems: 'center',
    gap: 6,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  userCallsign: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  userDetails: {
    fontSize: 13,
    color: '#475569',
  },
  logoutButton: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
  },
  logoutButtonText: {
    color: '#1e293b',
    fontSize: 14,
    fontWeight: '600',
  },
});
