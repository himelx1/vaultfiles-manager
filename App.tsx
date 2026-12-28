import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
} from '@expo-google-fonts/jetbrains-mono';
import { AppProvider, useApp } from './src/context/AppContext';
import { HomeScreen } from './src/screens/HomeScreen';
import { BrowserScreen } from './src/screens/BrowserScreen';
import { CategoryScreen } from './src/screens/CategoryScreen';
import { RecycleBinScreen } from './src/screens/RecycleBinScreen';
import { VideoPlayerScreen } from './src/screens/VideoPlayerScreen';
import { AudioPlayerScreen } from './src/screens/AudioPlayerScreen';
import { ImageViewerScreen } from './src/screens/ImageViewerScreen';
import { COLORS, FONTS, RADIUS } from './src/theme/tokens';

const AppShell: React.FC = () => {
  const {
    hasAccess,
    checkingAccess,
    requestAccess,
    refreshAccessAndData,
    currentScreen,
    goBack,
    toast,
  } = useApp();

  // Re-check storage permission when returning from Android Settings
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshAccessAndData();
    });
    return () => sub.remove();
  }, [refreshAccessAndData]);

  // Global Android hardware Back handler for non-browser screens
  useEffect(() => {
    if (currentScreen.name === 'browser') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => goBack());
    return () => sub.remove();
  }, [currentScreen.name, goBack]);

  if (checkingAccess && !hasAccess) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  if (!hasAccess) {
    return (
      <View style={styles.permissionWrap}>
        <View style={styles.permIcon}>
          <MaterialCommunityIcons name="folder-lock-open-outline" size={44} color={COLORS.accentLight} />
        </View>
        <Text style={styles.permTitle}>All Files Access Needed</Text>
        <Text style={styles.permDesc}>
          VaultFiles needs storage permission to browse Internal Storage and SD Card, manage folders, and move files to Recycle Bin.
        </Text>
        <TouchableOpacity onPress={requestAccess} style={styles.permBtn}>
          <Text style={styles.permBtnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const renderScreen = () => {
    switch (currentScreen.name) {
      case 'browser':
        return <BrowserScreen initialPath={currentScreen.path} volumeName={currentScreen.volumeName} />;
      case 'category':
        return <CategoryScreen category={currentScreen.category} />;
      case 'recycleBin':
        return <RecycleBinScreen />;
      case 'videoPlayer':
        return <VideoPlayerScreen item={currentScreen.item} />;
      case 'audioPlayer':
        return <AudioPlayerScreen item={currentScreen.item} playlist={currentScreen.playlist} />;
      case 'imageViewer':
        return <ImageViewerScreen item={currentScreen.item} gallery={currentScreen.gallery} />;
      case 'home':
      default:
        return <HomeScreen />;
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {renderScreen()}
      {toast ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
};

export default function App() {
  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor={COLORS.bg} />
      <AppProvider>
        <AppShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center' },
  permissionWrap: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  permIcon: {
    width: 82,
    height: 82,
    borderRadius: 24,
    backgroundColor: COLORS.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  permTitle: {
    fontFamily: FONTS.bold,
    fontSize: 21,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  permDesc: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 26,
  },
  permBtn: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: RADIUS.lg,
  },
  permBtnText: { fontFamily: FONTS.bold, fontSize: 15, color: '#FFFFFF' },
  toast: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  toastText: { fontFamily: FONTS.semiBold, fontSize: 12, color: COLORS.textPrimary },
});
