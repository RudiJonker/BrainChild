// The root layout wraps every screen in the app.
// It loads the fonts and sets up screen-to-screen navigation (a "stack").

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import {
  useFonts,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { colors } from '../src/theme';
import { GameProvider } from '../src/store/GameContext';
import { DialogProvider } from '../src/components/Dialog';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });

  // Show a plain dark screen for the split second the fonts take to load.
  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  // GameProvider shares the players and game choices with every screen.
  // DialogProvider lets every screen show the app's styled popup.
  return (
    <GameProvider>
      <DialogProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false, // each screen draws its own header
            contentStyle: { backgroundColor: colors.background },
            animation: 'fade',
          }}
        />
      </DialogProvider>
    </GameProvider>
  );
}
