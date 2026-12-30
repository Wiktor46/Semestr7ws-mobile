import { Platform, Pressable, Text } from 'react-native';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../context/auth';

function WebBackButton() {
  return (
    <Pressable
      onPress={() => router.navigate('/')}
      style={{ paddingHorizontal: 12, paddingVertical: 6 }}
      hitSlop={8}
    >
      <Text style={{ fontSize: 16, fontWeight: '600', color: '#2563eb' }}>
        ← Mapa
      </Text>
    </Pressable>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Stack>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen
            name="login"
            options={{ title: 'Logowanie', headerShown: false }}
          />
          <Stack.Screen
            name="register"
            options={{ title: 'Rejestracja', headerShown: false }}
          />
          <Stack.Screen
            name="propose"
            options={{
              title: 'Zgłoś przemiennik',
              headerBackTitle: 'Mapa',
            }}
          />
          <Stack.Screen
            name="feedback"
            options={{
              title: 'Feedback',
              headerBackTitle: 'Mapa',
            }}
          />
          <Stack.Screen
            name="repeater/[id]"
            options={{
              title: 'Szczegóły przemiennika',
              headerBackTitle: 'Mapa',
              ...(Platform.OS === 'web'
                ? { headerLeft: () => <WebBackButton /> }
                : {}),
            }}
          />
        </Stack>
        <StatusBar style="auto" />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
