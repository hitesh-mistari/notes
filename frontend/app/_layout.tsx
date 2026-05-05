import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Caveat_400Regular, Caveat_700Bold } from '@expo-google-fonts/caveat';
import * as SplashScreen from 'expo-splash-screen';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { View, Platform, StyleSheet } from 'react-native';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useFrameworkReady();

  const [fontsLoaded, fontError] = useFonts({
    Caveat_400Regular,
    Caveat_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  const AppContent = (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="entry/[id]"
          options={{
            animation: 'fade_from_bottom',
          }}
        />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="dark" />
    </>
  );

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webOuter as any}>
        <View style={styles.mobileContainer as any}>
          {AppContent}
        </View>
      </View>
    );
  }

  return AppContent;
}

const styles = StyleSheet.create({
  webOuter: {
    flex: 1,
    backgroundColor: '#F7F3E3', // Subtle paper-like background
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileContainer: {
    width: '100%',
    maxWidth: 480,
    // @ts-ignore
    height: Platform.OS === 'web' ? '100vh' : '100%',
    // @ts-ignore
    maxHeight: Platform.OS === 'web' ? '100vh' : 900,
    backgroundColor: '#FBF0B2',
    overflow: 'hidden',
    // @ts-ignore
    boxShadow: '0 0 40px rgba(0,0,0,0.08)',
  },
});
