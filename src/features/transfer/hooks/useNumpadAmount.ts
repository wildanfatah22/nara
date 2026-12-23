import { useCallback, useState } from 'react';

interface UseNumpadAmountOptions {
  /** Longest digit string accepted (e.g. 11 → up to Rp99.999.999.999). */
  maxDigits: number;
  /** Called on every key press, e.g. to clear a validation message. */
  onInput?: () => void;
}

/** Whole-Rupiah amount typed on `CustomNumpad` (no decimals, no leading zeros). */
export function useNumpadAmount({ maxDigits, onInput }: UseNumpadAmountOptions) {
  const [rawDigits, setRawDigits] = useState('0');

  const appendDigits = useCallback(
    (digits: string) => {
      onInput?.();
      setRawDigits((prev) => {
        const base = prev === '0' ? '' : prev;
        const next = `${base}${digits}`.replace(/^0+/, '') || '0';
        return next.length > maxDigits ? prev : next;
      });
    },
    [maxDigits, onInput]
  );

  const backspace = useCallback(() => {
    onInput?.();
    setRawDigits((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
  }, [onInput]);

  const clear = useCallback(() => setRawDigits('0'), []);
  /** Quick-amount chips: replaces the amount (whole Rupiah, within maxDigits). */
  const setAmount = useCallback(
    (value: number) => {
      const digits = String(Math.max(0, Math.trunc(value)));
      if (digits.length <= maxDigits) setRawDigits(digits);
    },
    [maxDigits]
  );

  return {
    amount: Number(rawDigits || '0'),
    appendDigits,
    backspace,
    clear,
    setAmount,
  };
}
