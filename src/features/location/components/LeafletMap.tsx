import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { colors, spacing, typography } from '@/theme';
import { BRANCH_TYPE_META, type BranchLocation, type LatLng } from '../utils/branchLocations';

interface LeafletMapProps {
  branches: BranchLocation[];
  me: LatLng;
  /** False while the position is the Jakarta fallback: no "you are here" dot then. */
  showMe: boolean;
  selectedId: string | null;
  /** Changing `key` moves the camera to `point`. */
  focus: { point: LatLng; zoom: number; key: number } | null;
  onSelect: (id: string) => void;
}

const ME_COLOR = '#2F80ED';

// shortcut: Leaflet from unpkg and tiles from tile.openstreetmap.org (no key, fine for a demo);
// bundle Leaflet locally and use a commercial tile provider before a real release.
const html = (center: LatLng) => `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>html,body,#map{height:100%;margin:0;background:#E6E8EC}</style>
</head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  const post = (m) => window.ReactNativeWebView.postMessage(JSON.stringify(m));
  if (!window.L) { post({ type: 'error' }); }
  else {
    const map = L.map('map', { zoomControl: false }).setView([${center.lat}, ${center.lng}], 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    const pins = L.layerGroup().addTo(map);
    let me = null;
    let fitted = false;
    window.naraUpdate = (d) => {
      pins.clearLayers();
      const bounds = [];
      d.branches.forEach((b) => {
        const on = b.id === d.selectedId;
        L.circleMarker([b.lat, b.lng], {
          radius: on ? 13 : 9, color: '#FFFFFF', weight: on ? 4 : 2,
          fillColor: b.color, fillOpacity: 1
        }).on('click', () => post({ type: 'select', id: b.id })).addTo(pins);
        bounds.push([b.lat, b.lng]);
      });
      if (me) { me.remove(); me = null; }
      if (d.showMe) {
        me = L.circleMarker([d.me.lat, d.me.lng], {
          radius: 8, color: '#FFFFFF', weight: 3, fillColor: '${ME_COLOR}', fillOpacity: 1
        }).addTo(map);
        bounds.push([d.me.lat, d.me.lng]);
      }
      if (!fitted && bounds.length > 1) { map.fitBounds(bounds, { padding: [32, 32] }); fitted = true; }
    };
    window.naraFocus = (lat, lng, zoom) => map.flyTo([lat, lng], zoom, { duration: 0.6 });
    post({ type: 'ready' });
  }
</script></body></html>`;

/**
 * OpenStreetMap + Leaflet inside a WebView: no API key and no billing. Pin taps come back
 * through postMessage; pins and camera are pushed in with injectJavaScript.
 */
export function LeafletMap({ branches, me, showMe, selectedId, focus, onSelect }: LeafletMapProps) {
  // The typings default the props generic to `undefined`, which makes every prop `never`.
  const webRef = useRef<WebView<object>>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  // The page is built once; later changes go through injectJavaScript, not a reload.
  const [source] = useState(() => ({ html: html(me) }));

  const payload = useMemo(
    () =>
      JSON.stringify({
        branches: branches.map((b) => ({
          id: b.id,
          lat: b.lat,
          lng: b.lng,
          color: BRANCH_TYPE_META[b.type].color,
        })),
        me,
        showMe,
        selectedId,
      }),
    [branches, me, showMe, selectedId]
  );

  useEffect(() => {
    if (state !== 'ready') return;
    webRef.current?.injectJavaScript(`window.naraUpdate(${payload}); true;`);
  }, [payload, state]);

  useEffect(() => {
    if (state !== 'ready' || !focus) return;
    const { point, zoom } = focus;
    webRef.current?.injectJavaScript(
      `window.naraFocus(${point.lat}, ${point.lng}, ${zoom}); true;`
    );
  }, [focus, state]);

  const handleMessage = (event: WebViewMessageEvent) => {
    let message: { type?: string; id?: unknown };
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    if (message.type === 'ready') setState('ready');
    else if (message.type === 'error') setState('error');
    else if (message.type === 'select' && typeof message.id === 'string') onSelect(message.id);
  };

  return (
    <View style={styles.wrapper}>
      <WebView<object>
        ref={webRef}
        source={source}
        originWhitelist={['*']}
        onMessage={handleMessage}
        onError={() => setState('error')}
        // The page only draws the map; nothing in it needs file or form access.
        allowFileAccess={false}
        setSupportMultipleWindows={false}
        style={styles.web}
        accessibilityLabel="Peta lokasi cabang, ATM, dan Agen46 BNI"
      />
      {state !== 'ready' ? (
        <View style={styles.overlay} pointerEvents="none">
          {state === 'loading' ? (
            <ActivityIndicator color={colors.tealInk} />
          ) : (
            <Text style={styles.overlayText}>
              Peta tidak bisa dimuat. Cek koneksi internet, daftar lokasi di bawah tetap bisa
              dipakai.
            </Text>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    overflow: 'hidden',
    backgroundColor: colors.borderLight,
  },
  web: {
    flex: 1,
    backgroundColor: colors.borderLight,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.borderLight,
  },
  overlayText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
