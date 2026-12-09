import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { PrimaryButton } from '@/components';
import { ENV } from '@/config/env';
import { colors, radius, spacing, typography } from '@/theme';
import {
  getCurrentWibDateIso,
  getCurrentWibYearMonth,
  getDaysAgoWibIso,
  getDefaultActivePeriod,
  MONTH_NAMES_FULL_ID,
} from '@/utils/periodUtils';

interface DateRangePickerModalProps {
  visible: boolean;
  initialStartDate: string | null;
  initialEndDate: string | null;
  onClose: () => void;
  onSave: (startDate: string, endDate: string) => void;
}

const WEEKDAYS = ['M', 'S', 'S', 'R', 'K', 'J', 'S'] as const;

function resolveDefaultRangeAndAnchor() {
  if (ENV.USE_MOCK_API) {
    const period = getDefaultActivePeriod(true);
    const [y, m] = period.split('-').map(Number);
    return {
      todayIso: `${period}-27`,
      defaultStart: `${period}-25`,
      defaultEnd: `${period}-27`,
      viewMonth: { year: y, month: m - 1 },
    };
  }
  const { year, monthIndex } = getCurrentWibYearMonth();
  const todayIso = getCurrentWibDateIso();
  return {
    todayIso,
    defaultStart: getDaysAgoWibIso(2),
    defaultEnd: todayIso,
    viewMonth: { year, month: monthIndex },
  };
}

function buildMonthGrid(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < firstDay; i += 1) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    cells.push(`${year}-${mm}-${dd}`);
  }
  return cells;
}

function formatRangeSummary(start: string | null, end: string | null): string {
  if (!start) return 'Pilih tanggal awal dan akhir';
  const formatPart = (iso: string) => {
    const [y, m, d] = iso.split('-');
    const monthName = MONTH_NAMES_FULL_ID[Number(m) - 1] ?? m;
    return `${Number(d)} ${monthName} ${y}`;
  };
  if (!end || start === end) return formatPart(start);
  return `${formatPart(start)} - ${formatPart(end)}`;
}

/**
 * Full-screen calendar date range picker matching riwayattransaksi.mp4 (00:21 - 00:24).
 */
export function DateRangePickerModal({
  visible,
  initialStartDate,
  initialEndDate,
  onClose,
  onSave,
}: DateRangePickerModalProps) {
  const insets = useSafeAreaInsets();
  const defaults = useMemo(() => resolveDefaultRangeAndAnchor(), []);
  const [viewMonth, setViewMonth] = useState(defaults.viewMonth);
  const [startDate, setStartDate] = useState<string | null>(initialStartDate);
  const [endDate, setEndDate] = useState<string | null>(initialEndDate);

  // Reset the range to the applied filter (or this month) each time the picker opens.
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      const fresh = resolveDefaultRangeAndAnchor();
      setStartDate(initialStartDate ?? fresh.defaultStart);
      setEndDate(initialEndDate ?? fresh.defaultEnd);
      setViewMonth(fresh.viewMonth);
    }
  }

  const cells = useMemo(
    () => buildMonthGrid(viewMonth.year, viewMonth.month),
    [viewMonth]
  );

  const shiftMonth = (delta: -1 | 1) => {
    setViewMonth((prev) => {
      const next = prev.month + delta;
      if (next < 0) return { year: prev.year - 1, month: 11 };
      if (next > 11) return { year: prev.year + 1, month: 0 };
      return { year: prev.year, month: next };
    });
  };

  const handleDayPress = (iso: string) => {
    if (!startDate || (startDate && endDate)) {
      setStartDate(iso);
      setEndDate(null);
      return;
    }
    if (iso < startDate) {
      setEndDate(startDate);
      setStartDate(iso);
    } else {
      setEndDate(iso);
    }
  };

  const handleReset = () => {
    const fresh = resolveDefaultRangeAndAnchor();
    setStartDate(fresh.defaultStart);
    setEndDate(fresh.defaultEnd);
  };

  const handleSave = () => {
    if (!startDate) return;
    onSave(startDate, endDate ?? startDate);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <Pressable
            onPress={() => shiftMonth(-1)}
            hitSlop={10}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <ChevronLeft size={20} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.monthHeader}>
            {MONTH_NAMES_FULL_ID[viewMonth.month]} {viewMonth.year}
          </Text>
          <View style={styles.topRight}>
            <Pressable
              onPress={() => shiftMonth(1)}
              hitSlop={10}
              style={({ pressed }) => [pressed && styles.pressed]}
            >
              <ChevronRight size={20} color={colors.textPrimary} />
            </Pressable>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={22} color={colors.textPrimary} />
            </Pressable>
          </View>
        </View>

        {/* Range summary + Reset */}
        <View style={styles.summaryRow}>
          <Text style={styles.rangeText}>{formatRangeSummary(startDate, endDate)}</Text>
          <Pressable onPress={handleReset} hitSlop={8}>
            <Text style={styles.resetText}>Reset</Text>
          </Pressable>
        </View>

        {/* Weekday headers */}
        <View style={styles.weekdayRow}>
          {WEEKDAYS.map((d, idx) => (
            <Text key={idx} style={styles.weekdayCell}>
              {d}
            </Text>
          ))}
        </View>

        <ScrollView contentContainerStyle={styles.gridWrap}>
          <View style={styles.grid}>
            {cells.map((iso, idx) => {
              if (!iso) {
                return <View key={`empty_${idx}`} style={styles.dayCell} />;
              }

              const dayNum = Number(iso.slice(-2));
              const isStart = iso === startDate;
              const isEnd = iso === endDate;
              const inRange =
                Boolean(startDate && endDate) &&
                iso > (startDate ?? '') &&
                iso < (endDate ?? '');
              const isToday = iso === defaults.todayIso;

              return (
                <Pressable
                  key={iso}
                  onPress={() => handleDayPress(iso)}
                  style={[
                    styles.dayCell,
                    inRange && styles.inRangeCell,
                    (isStart || isEnd) && styles.selectedCell,
                  ]}
                >
                  {isToday ? <Text style={styles.todayTag}>Hari ini</Text> : null}
                  <Text
                    style={[
                      styles.dayText,
                      (isStart || isEnd) && styles.selectedDayText,
                    ]}
                  >
                    {dayNum}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, spacing.md) },
          ]}
        >
          <PrimaryButton
            label="Simpan"
            disabled={!startDate}
            onPress={handleSave}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  monthHeader: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.bgSecondary,
  },
  rangeText: {
    ...typography.bodyBold,
    color: colors.tealInk,
  },
  resetText: {
    ...typography.bodyBold,
    color: colors.brandOrangeDark,
  },
  weekdayRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  weekdayCell: {
    width: '14.285%',
    textAlign: 'center',
    ...typography.captionMedium,
    color: colors.textSecondary,
  },
  gridWrap: {
    paddingHorizontal: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: spacing.xs,
  },
  dayCell: {
    width: '14.285%',
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  inRangeCell: {
    backgroundColor: colors.infoMint,
    borderRadius: 0,
  },
  selectedCell: {
    backgroundColor: colors.tealInk,
    borderRadius: radius.sm,
  },
  todayTag: {
    fontSize: 8,
    color: colors.textSecondary,
    fontWeight: '600',
    marginBottom: -2,
  },
  dayText: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  selectedDayText: {
    color: colors.bgPrimary,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    backgroundColor: colors.bgPrimary,
  },
  pressed: {
    opacity: 0.72,
  },
});
