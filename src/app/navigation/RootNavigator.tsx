import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthLoginModal } from '@/features/auth/screens/AuthLoginModal';
import { PreLoginScreen } from '@/features/auth/screens/PreLoginScreen';
import { SplashScreen } from '@/features/auth/screens/SplashScreen';
import { DashboardScreen } from '@/features/dashboard/screens/DashboardScreen';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasSeenSplash = useUiStore((s) => s.hasSeenSplash);

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={hasSeenSplash ? 'PreLogin' : 'Splash'}
        screenOptions={{ headerShown: false }}
      >
        {!isAuthenticated ? (
          <>
            <Stack.Screen name="Splash" component={SplashScreen} />
            <Stack.Screen name="PreLogin" component={PreLoginScreen} />
            <Stack.Screen
              name="AuthLogin"
              component={AuthLoginModal}
              options={{ presentation: 'modal' }}
            />
          </>
        ) : (
          <Stack.Screen name="Dashboard" component={DashboardScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
