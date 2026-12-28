import React, { useMemo, useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Clock, Crosshair, MapPin, Navigation, ShieldCheck, X } from 'lucide-react-native';
import { PrimaryButton, QueryErrorState, ScreenHeader, SkeletonShimmer } from '@/components';
import { useUiStore } from '@/store/uiStore';
import { colors, radius, spacing, typography } from '@/theme';
import { LeafletMap } from '../components/LeafletMap';
import { useBranchLocations } from '../hooks/useBranchLocations';
import { useUserLocation } from '../hooks/useUserLocation';
import {
  BRANCH_TYPE_META,
  BRANCH_TYPES,
  directionsUrl,
  formatDistance,
  sortByDistance,
  type BranchType,
  type BranchWithDistance,
} from '../utils/branchLocations';

const FILTERS: { key: BranchType | null; label: string }[] = [
  { key: null, label: 'Semua' },
  ...BRANCH_TYPES.map((type) => ({ key: type, label: BRANCH_TYPE_META[type].label })),
];

/** Lokasi BNI: nearest branch, ATM and Agen46 on an OpenStreetMap map. */
export function BranchLocatorScreen() {
  const insets = useSafeAreaInsets();
  const showToast = useUiStore((s) => s.showToast);
  const { status, locations, retry } = useBranchLocations();
  const location = useUserLocation();
  const [filter, setFilter] = useState<BranchType | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pickedFocus, setFocus] = useState<{
    point: { lat: number; lng: number };
    zoom: number;
    key: number;
  } | null>(null);
  // Until the user picks something, follow GPS once it answers.
  const focus =
    pickedFocus ??
    (location.state === 'granted' ? { point: location.position, zoom: 14, key: 0 } : null);

  const nearest = useMemo(
    () => sortByDistance(locations, location.position, filter),
    [locations, location.position, filter]
  );
  const selected = nearest.find((b) => b.id === selectedId) ?? null;

  const select = (branch: BranchWithDistance) => {
    setSelectedId(branch.id);
    setFocus({ point: branch, zoom: 16, key: Date.now() });
  };

  const openRoute = async (branch: BranchWithDistance) => {
    try {
      await Linking.openURL(directionsUrl(branch));
    } catch {
      showToast('Aplikasi peta tidak bisa dibuka.', 'error');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScreenHeader title="Lokasi BNI" />

      <View style={styles.mapBox}>
        <LeafletMap
          branches={nearest}
          me={location.position}
          showMe={location.state === 'granted'}
          selectedId={selectedId}
          focus={focus}
          onSelect={(id) => {
            const branch = nearest.find((b) => b.id === id);
            if (branch) select(branch);
          }}
        />
        {location.state === 'granted' ? (
          <Pressable
            onPress={() => setFocus({ point: location.position, zoom: 15, key: Date.now() })}
            style={styles.meButton}
            accessibilityRole="button"
            accessibilityLabel="Ke lokasi saya"
          >
            <Crosshair size={20} color={colors.textPrimary} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.chips}>
        {FILTERS.map((item) => {
          const active = filter === item.key;
          const dot = item.key ? BRANCH_TYPE_META[item.key].color : null;
          return (
            <Pressable
              key={item.label}
              onPress={() => {
                setFilter(item.key);
                setSelectedId(null);
              }}
              style={[styles.chip, active && styles.chipActive]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              {dot ? <View style={[styles.chipDot, { backgroundColor: dot }]} /> : null}
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {location.state === 'ask' ? (
        <ConsentCard onAllow={location.request} onSkip={location.skip} />
      ) : location.state === 'fallback' ? (
        <View style={styles.fallback}>
          <Text style={styles.fallbackText}>
            Lokasimu tidak dipakai, jadi jarak dihitung dari Jakarta Pusat.
          </Text>
          <Pressable onPress={location.request} hitSlop={8} accessibilityRole="button">
            <Text style={styles.link}>Pakai lokasiku</Text>
          </Pressable>
        </View>
      ) : location.state === 'locating' ? (
        <View style={styles.fallback}>
          <Text style={styles.fallbackText}>Mencari lokasimu...</Text>
        </View>
      ) : null}

      {status === 'loading' ? (
        <View style={styles.list}>
          {[0, 1, 2].map((i) => (
            <SkeletonShimmer key={i} height={64} style={styles.skeleton} />
          ))}
        </View>
      ) : status === 'error' || status === 'off' ? (
        <QueryErrorState subject="daftar lokasi BNI" onRetry={retry} style={styles.list} />
      ) : (
        <FlatList
          data={nearest}
          keyExtractor={(item) => item.id}
          style={styles.list}
          contentContainerStyle={{ paddingBottom: insets.bottom + spacing.lg }}
          ListEmptyComponent={
            <Text style={styles.empty}>Belum ada lokasi untuk kategori ini.</Text>
          }
          renderItem={({ item }) => (
            <BranchRow
              branch={item}
              selected={item.id === selectedId}
              onPress={() => select(item)}
            />
          )}
        />
      )}

      {selected ? (
        <View style={[styles.detail, { paddingBottom: insets.bottom + spacing.md }]}>
          <View style={styles.detailTop}>
            <TypeBadge type={selected.type} />
            <Pressable
              onPress={() => setSelectedId(null)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Tutup detail lokasi"
            >
              <X size={20} color={colors.textSecondary} />
            </Pressable>
          </View>
          <Text style={styles.detailName}>{selected.name}</Text>
          <Text style={styles.detailMeta}>{selected.address}</Text>
          <View style={styles.detailRow}>
            <Clock size={14} color={colors.textSecondary} />
            <Text style={styles.detailMeta}>{selected.hours}</Text>
            <Text style={styles.detailDistance}>{formatDistance(selected.distanceKm)}</Text>
          </View>
          <PrimaryButton
            label="Buka Rute"
            onPress={() => void openRoute(selected)}
            leftIcon={<Navigation size={18} color={colors.textPrimary} />}
          />
        </View>
      ) : null}
    </View>
  );
}

/** Shown before the OS dialog: why location is asked and where it goes (UU PDP). */
function ConsentCard({ onAllow, onSkip }: { onAllow: () => void; onSkip: () => void }) {
  return (
    <View style={styles.consent}>
      <View style={styles.consentHead}>
        <ShieldCheck size={20} color={colors.tealInk} />
        <Text style={styles.consentTitle}>Cari yang paling dekat?</Text>
      </View>
      <Text style={styles.consentBody}>
        Izinkan lokasi supaya wondr bisa mengurutkan cabang, ATM, dan Agen46 dari yang terdekat.
        Lokasimu hanya dipakai di HP ini untuk menghitung jarak, tidak dikirim ke server.
      </Text>
      <View style={styles.consentActions}>
        <Pressable onPress={onSkip} style={styles.skipBtn} accessibilityRole="button">
          <Text style={styles.skipText}>Nanti saja</Text>
        </Pressable>
        <PrimaryButton label="Izinkan lokasi" onPress={onAllow} style={styles.allowBtn} />
      </View>
    </View>
  );
}

function TypeBadge({ type }: { type: BranchType }) {
  const meta = BRANCH_TYPE_META[type];
  return (
    <View style={[styles.badge, { borderColor: meta.color }]}>
      <View style={[styles.chipDot, { backgroundColor: meta.color }]} />
      <Text style={styles.badgeText}>{meta.label}</Text>
    </View>
  );
}

function BranchRow({
  branch,
  selected,
  onPress,
}: {
  branch: BranchWithDistance;
  selected: boolean;
  onPress: () => void;
}) {
  const meta = BRANCH_TYPE_META[branch.type];
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, (selected || pressed) && styles.rowActive]}
      accessibilityRole="button"
      accessibilityLabel={`${meta.label} ${branch.name}, ${formatDistance(branch.distanceKm)}`}
    >
      <View style={[styles.rowIcon, { backgroundColor: meta.color }]}>
        <MapPin size={16} color={colors.bgPrimary} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowName} numberOfLines={1}>
          {branch.name}
        </Text>
        <Text style={styles.rowMeta} numberOfLines={1}>
          {meta.label} · {branch.hours}
        </Text>
      </View>
      <Text style={styles.rowDistance}>{formatDistance(branch.distanceKm)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  mapBox: {
    height: 300,
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  meButton: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.sm,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  chips: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  chipActive: {
    backgroundColor: colors.surfaceDark,
    borderColor: colors.surfaceDark,
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipText: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  chipTextActive: {
    color: colors.bgPrimary,
  },
  consent: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.infoMint,
    gap: spacing.sm,
  },
  consentHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  consentTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  consentBody: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  consentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  skipBtn: {
    paddingHorizontal: spacing.md,
    height: 44,
    justifyContent: 'center',
  },
  skipText: {
    ...typography.captionMedium,
    color: colors.textSecondary,
  },
  allowBtn: {
    flex: 1,
  },
  fallback: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.bgSecondary,
  },
  fallbackText: {
    ...typography.caption,
    flex: 1,
    color: colors.textSecondary,
  },
  link: {
    ...typography.captionMedium,
    color: colors.tealInk,
  },
  list: {
    flex: 1,
    marginTop: spacing.sm,
  },
  skeleton: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    borderRadius: radius.md,
  },
  empty: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    padding: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  rowActive: {
    backgroundColor: colors.bgSecondary,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
  rowName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  rowMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  rowDistance: {
    ...typography.captionMedium,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  detail: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    gap: spacing.xs,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    backgroundColor: colors.bgPrimary,
    elevation: 12,
    shadowColor: colors.shadow,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
  },
  detailTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailName: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  detailMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: spacing.sm,
  },
  detailDistance: {
    ...typography.captionMedium,
    marginLeft: 'auto',
    color: colors.textPrimary,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    height: 26,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  badgeText: {
    ...typography.micro,
    color: colors.textPrimary,
  },
});
