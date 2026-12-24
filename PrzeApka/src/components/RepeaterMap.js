import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { LEAFLET_HTML } from './leafletHtml';

export default function RepeaterMap({ repeaters, onSelectRepeater }) {
  const webViewRef = useRef(null);
  const loadedRef = useRef(false);

  const pushRepeatersToMap = (items) => {
    if (!webViewRef.current || !loadedRef.current) return;
    const payload = JSON.stringify(items || []);
    webViewRef.current.injectJavaScript(
      `window.setRepeaters(${payload}); true;`
    );
  };

  useEffect(() => {
    pushRepeatersToMap(repeaters);
  }, [repeaters]);

  const handleMessage = (event) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg?.type === 'select' && msg.id && onSelectRepeater) {
        onSelectRepeater(msg.id);
      }
    } catch {
      // ignore malformed messages
    }
  };

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: LEAFLET_HTML }}
        style={styles.webview}
        javaScriptEnabled
        domStorageEnabled
        onLoadEnd={() => {
          loadedRef.current = true;
          pushRepeatersToMap(repeaters);
        }}
        onMessage={handleMessage}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e2e8f0',
  },
  webview: {
    flex: 1,
  },
});
