import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { LEAFLET_HTML } from './leafletHtml';

export default function RepeaterMap({ repeaters, onSelectRepeater }) {
  const iframeRef = useRef(null);
  const loadedRef = useRef(false);

  const pushRepeatersToMap = (items) => {
    const win = iframeRef.current?.contentWindow;
    if (!win || !loadedRef.current) return;
    win.postMessage({ type: 'setRepeaters', repeaters: items || [] }, '*');
  };

  useEffect(() => {
    pushRepeatersToMap(repeaters);
  }, [repeaters]);

  useEffect(() => {
    const handleMessage = (event) => {
      try {
        const msg =
          typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (msg?.type === 'select' && msg.id && onSelectRepeater) {
          iframeRef.current?.blur?.();
          onSelectRepeater(msg.id);
        }
      } catch {
        // ignore malformed messages
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onSelectRepeater]);

  return (
    <View style={styles.container}>
      <iframe
        ref={iframeRef}
        title="Mapa przemienników"
        srcDoc={LEAFLET_HTML}
        style={iframeStyle}
        onLoad={() => {
          loadedRef.current = true;
          pushRepeatersToMap(repeaters);
        }}
      />
    </View>
  );
}

const iframeStyle = {
  width: '100%',
  height: '100%',
  border: 'none',
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e2e8f0',
  },
});
