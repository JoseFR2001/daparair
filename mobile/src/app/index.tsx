import * as Linking from 'expo-linking';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import type {
  ShouldStartLoadRequest,
  WebViewHttpErrorEvent,
  WebViewMessageEvent,
} from 'react-native-webview/lib/WebViewTypes';

import {
  WEBVIEW_BRIDGE_SCRIPT,
  buildTargetWebUrl,
  classifyNavigationUrl,
  resolveExplicitTargetWebUrl,
} from '@/lib/geoParser';

type ThemeMode = 'light' | 'dark';

const LIGHT_BACKGROUND = '#F7F8FA';
const DARK_BACKGROUND = '#090E1A';

// Module-level guard so stale Android Activity.getIntent() URIs returned by
// Linking.getInitialURL() are never re-applied across screen remounts.
let consumedColdStartRawUrl: string | null = null;

export default function HomeScreen() {
  const router = useRouter();
  const { incoming } = useLocalSearchParams<{ incoming?: string | string[] }>();
  const incomingParam = Array.isArray(incoming) ? incoming[0] : incoming;

  const initialExplicitUrl = resolveExplicitTargetWebUrl(incomingParam);
  const initialUrl = buildTargetWebUrl(incomingParam);

  const webViewRef = useRef<WebView<Record<string, unknown>> | null>(null);
  const currentUrlRef = useRef<string>(initialUrl);
  const initialColdStartUrlRef = useRef<string | null>(initialExplicitUrl);
  const didSkipInitialParamRef = useRef<boolean>(false);

  const [targetUrl, setTargetUrl] = useState<string>(initialUrl);
  const [canGoBack, setCanGoBack] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [theme, setTheme] = useState<ThemeMode>('light');

  const applyIncomingUrl = useCallback((rawUrl: string | null | undefined) => {
    const resolved = resolveExplicitTargetWebUrl(rawUrl);
    if (!resolved) {
      return;
    }

    currentUrlRef.current = resolved;
    setHasError(false);
    setCanGoBack(false);
    setIsLoading(true);
    setTargetUrl(resolved);
    setReloadNonce((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!didSkipInitialParamRef.current) {
      didSkipInitialParamRef.current = true;
      if (incomingParam) {
        router.replace('/');
      }
      return;
    }

    if (incomingParam) {
      applyIncomingUrl(incomingParam);
      router.replace('/');
    }
  }, [incomingParam, applyIncomingUrl, router]);

  useEffect(() => {
    let active = true;

    void Linking.getInitialURL()
      .then((initialLinkingUrl) => {
        if (!active || !initialLinkingUrl) {
          return;
        }

        if (consumedColdStartRawUrl === initialLinkingUrl) {
          return;
        }
        consumedColdStartRawUrl = initialLinkingUrl;

        const resolved = resolveExplicitTargetWebUrl(initialLinkingUrl);
        if (!resolved) {
          return;
        }

        if (
          initialColdStartUrlRef.current &&
          resolved === initialColdStartUrlRef.current
        ) {
          initialColdStartUrlRef.current = null;
          return;
        }

        initialColdStartUrlRef.current = null;
        applyIncomingUrl(initialLinkingUrl);
      })
      .catch(() => {});

    const subscription = Linking.addEventListener('url', ({ url }) => {
      initialColdStartUrlRef.current = null;
      applyIncomingUrl(url);
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, [applyIncomingUrl]);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      return false;
    });

    return () => {
      subscription.remove();
    };
  }, [canGoBack]);

  const handleShouldStartLoadWithRequest = useCallback(
    (request: ShouldStartLoadRequest): boolean => {
      const action = classifyNavigationUrl(request.url);
      if (action === 'allow-webview') {
        return true;
      }
      if (action === 'open-external') {
        if (request.isTopFrame !== false) {
          const normalizedUrl = request.url.trim();
          void Linking.openURL(normalizedUrl).catch(() => {});
        }
        return false;
      }
      return false;
    },
    []
  );

  const handleNavigationStateChange = useCallback((navState: WebViewNavigation) => {
    if (navState.url) {
      currentUrlRef.current = navState.url;
    }
    setCanGoBack(navState.canGoBack);
  }, []);

  const handleMessage = useCallback((event: WebViewMessageEvent) => {
    try {
      const payload: unknown = JSON.parse(event.nativeEvent.data);
      if (
        payload &&
        typeof payload === 'object' &&
        'type' in payload &&
        payload.type === 'theme' &&
        'theme' in payload &&
        (payload.theme === 'dark' || payload.theme === 'light')
      ) {
        setTheme(payload.theme);
      }
    } catch {
      // Ignore malformed or unrelated bridge messages
    }
  }, []);

  const handleRetry = useCallback(() => {
    setHasError(false);
    setIsLoading(true);
    setReloadNonce((prev) => prev + 1);
  }, []);

  const isDark = theme === 'dark';
  const surfaceBackground = isDark ? DARK_BACKGROUND : LIGHT_BACKGROUND;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: surfaceBackground }]}
      edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {hasError ? (
        <View
          style={[
            styles.errorContainer,
            { backgroundColor: surfaceBackground },
          ]}>
          <Text style={[styles.errorTitle, isDark && styles.errorTitleDark]}>
            No se pudo cargar el mapa
          </Text>
          <Text
            style={[
              styles.errorDescription,
              isDark && styles.errorDescriptionDark,
            ]}>
            Verifique su conexión a internet e intente nuevamente.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={handleRetry}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.retryButtonPressed,
            ]}>
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.webViewWrapper}>
          <WebView<Record<string, unknown>>
            key={`${targetUrl}#${reloadNonce}`}
            ref={webViewRef}
            source={{ uri: targetUrl }}
            originWhitelist={['*']}
            injectedJavaScript={WEBVIEW_BRIDGE_SCRIPT}
            onMessage={handleMessage}
            onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
            onNavigationStateChange={handleNavigationStateChange}
            onLoadStart={() => setIsLoading(true)}
            onLoadEnd={() => {
              setIsLoading(false);
              setHasLoadedOnce(true);
            }}
            onError={() => {
              setIsLoading(false);
              setHasError(true);
            }}
            onHttpError={(event: WebViewHttpErrorEvent) => {
              const { statusCode, url } = event.nativeEvent;
              const isMainDocument =
                url === currentUrlRef.current || url === targetUrl;
              if (statusCode >= 500 && isMainDocument) {
                setIsLoading(false);
                setHasError(true);
              }
            }}
            javaScriptEnabled
            domStorageEnabled
            allowFileAccess={false}
            allowFileAccessFromFileURLs={false}
            allowUniversalAccessFromFileURLs={false}
            mixedContentMode="never"
            thirdPartyCookiesEnabled={false}
            saveFormDataDisabled
            setSupportMultipleWindows={false}
            allowsBackForwardNavigationGestures
            style={[styles.webView, { backgroundColor: surfaceBackground }]}
          />

          {isLoading && !hasLoadedOnce && (
            <View
              style={[
                styles.loadingOverlay,
                { backgroundColor: surfaceBackground },
              ]}
              pointerEvents="none">
              <ActivityIndicator size="large" color="#1D4ED8" />
              <Text
                style={[styles.loadingText, isDark && styles.loadingTextDark]}>
                Cargando mapa...
              </Text>
            </View>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LIGHT_BACKGROUND,
  },
  webViewWrapper: {
    flex: 1,
  },
  webView: {
    flex: 1,
    backgroundColor: LIGHT_BACKGROUND,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: LIGHT_BACKGROUND,
    gap: 12,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#334155',
  },
  loadingTextDark: {
    color: '#CBD5E1',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    backgroundColor: LIGHT_BACKGROUND,
    gap: 12,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  errorTitleDark: {
    color: '#F8FAFC',
  },
  errorDescription: {
    fontSize: 15,
    lineHeight: 22,
    color: '#475569',
    textAlign: 'center',
    maxWidth: 320,
  },
  errorDescriptionDark: {
    color: '#94A3B8',
  },
  retryButton: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#1D4ED8',
  },
  retryButtonPressed: {
    opacity: 0.85,
  },
  retryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
