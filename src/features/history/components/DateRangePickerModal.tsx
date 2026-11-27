import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { PrimaryButton } from '@/components';
import { colors, radius, spacing, typography } from '@/theme';

interface DateRangePickerModalProps {
  visible: boolean;
  initialStartDate: string | null;
  initialEndDate: string | null;
  onClose: () => void;
  onSave: (startDate: string, endDate: string) => void;
}

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const WEEKDAYS = ['M', 'S', 'S', 'R', 'K', 'J', 'S'] as const;
const TODAY_ISO = '2026-11-27';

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
    const monthName = MONTH_NAMES[Number(m) - 1] ?? m;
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
  const [viewMonth, setViewMonth] = useState({ year: 2026, month: 10 }); // Nov 2026 (0-indexed)
  const [startDate, setStartDate] = useState<string | null>(initialStartDate);
  const [endDate, setEndDate] = useState<string | null>(initialEndDate);

  useEffect(() => {
    if (visible) {
      setStartDate(initialStartDate ?? '2026-11-25');
      setEndDate(initialEndDate ?? '2026-11-27');
      setViewMonth({ year: 2026, month: 10 });
    }
  }, [visible, initialStartDate, initialEndDate]);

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
    setStartDate('2026-11-25');
    setEndDate('2026-11-27');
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
            {MONTH_NAMES[viewMonth.month]} {viewMonth.year}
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
              const isToday = iso === TODAY_ISO;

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
    color: '#1E7A6D',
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
    backgroundColor: '#1E7A6D',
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
