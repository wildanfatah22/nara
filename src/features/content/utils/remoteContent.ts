import type { PromoItem, PromoPlacement } from '@/services/api/types';

/**
 * Remote content from Firestore is marketing copy only (no customer data). Everything read from
 * it is untrusted: a document typed wrong in the Console is skipped instead of crashing a screen.
 * The limits match firestore.rules.
 */
export const BANNER_LIMITS = { title: 60, subtitle: 80, tag: 24, periodLabel: 24, order: 999 };
export const BANNER_PLACEMENTS: readonly PromoPlacement[] = ['prelogin', 'dashboard'];

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;
const MAX_URL_LENGTH = 500;

export interface BannerDoc {
  id: string;
  placement: PromoPlacement;
  title: string;
  subtitle: string;
  tag: string;
  periodLabel: string;
  bgColor: string;
  imageUrl: string | null;
  order: number;
  active: boolean;
}

/** What the admin form edits; `order` stays text until it is validated. */
export interface BannerFormValues {
  title: string;
  subtitle: string;
  tag: string;
  periodLabel: string;
  bgColor: string;
  imageUrl: string;
  order: string;
  active: boolean;
}

export type BannerWrite = Omit<BannerDoc, 'id'>;

function isHttpsUrl(value: unknown): value is string {
  return (
    typeof value === 'string' && value.startsWith('https://') && value.length <= MAX_URL_LENGTH
  );
}

function isText(value: unknown, max: number, min = 0): value is string {
  return typeof value === 'string' && value.trim().length >= min && value.length <= max;
}

/** One Firestore document as a banner, or null when any field breaks the schema. */
export function parseBannerDoc(id: string, data: Record<string, unknown>): BannerDoc | null {
  const { placement, title, subtitle, tag, periodLabel, bgColor, imageUrl, order, active } = data;
  if (!BANNER_PLACEMENTS.includes(placement as PromoPlacement)) return null;
  if (!isText(title, BANNER_LIMITS.title, 1)) return null;
  if (!isText(subtitle, BANNER_LIMITS.subtitle)) return null;
  if (!isText(tag, BANNER_LIMITS.tag)) return null;
  if (!isText(periodLabel, BANNER_LIMITS.periodLabel)) return null;
  if (typeof bgColor !== 'string' || !HEX_COLOR.test(bgColor)) return null;
  if (imageUrl !== null && imageUrl !== undefined && !isHttpsUrl(imageUrl)) return null;
  if (!Number.isInteger(order) || (order as number) < 0) return null;
  if (typeof active !== 'boolean') return null;
  return {
    id,
    placement: placement as PromoPlacement,
    title,
    subtitle,
    tag,
    periodLabel,
    bgColor,
    imageUrl: imageUrl ?? null,
    order: order as number,
    active,
  };
}

/** Valid banners sorted for the admin list (inactive ones included). */
export function sortBanners(docs: BannerDoc[]): BannerDoc[] {
  return [...docs].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
}

/** Active banners in display order, in the shape the carousel already renders. */
export function toPromoItems(docs: BannerDoc[]): PromoItem[] {
  return sortBanners(docs)
    .filter((doc) => doc.active)
    .map(({ id, title, subtitle, tag, periodLabel, bgColor, imageUrl }) => ({
      id,
      title,
      subtitle,
      tag,
      periodLabel,
      bgColor,
      imageUrl,
    }));
}

export interface MenuIconOverride {
  key: string;
  label?: string;
  iconUrl?: string | null;
  tileColor?: string | null;
  order?: number;
  visible?: boolean;
}

/** One `app_menu_icons` document; bad fields are dropped one by one, the rest still applies. */
export function parseMenuIconDoc(key: string, data: Record<string, unknown>): MenuIconOverride {
  const override: MenuIconOverride = { key };
  if (isText(data.label, 24, 1)) override.label = data.label;
  if (isHttpsUrl(data.iconUrl)) override.iconUrl = data.iconUrl;
  if (typeof data.tileColor === 'string' && HEX_COLOR.test(data.tileColor)) {
    override.tileColor = data.tileColor;
  }
  if (Number.isInteger(data.order)) override.order = data.order as number;
  if (typeof data.visible === 'boolean') override.visible = data.visible;
  return override;
}

/**
 * Applies remote label, icon, colour, order and visibility to the app's own menu items.
 * Keys the app does not know are ignored: what a tile does on tap stays in code.
 */
export function mergeMenuIcons<T extends { key: string; label: string; tileColor: string }>(
  local: readonly T[],
  overrides: readonly MenuIconOverride[]
): (T & { iconUrl: string | null })[] {
  const byKey = new Map(overrides.map((item) => [item.key, item]));
  return local
    .map((item, index) => {
      const remote = byKey.get(item.key);
      return {
        item: {
          ...item,
          label: remote?.label ?? item.label,
          tileColor: remote?.tileColor ?? item.tileColor,
          iconUrl: remote?.iconUrl ?? null,
        },
        order: remote?.order ?? index,
        // On a tie, the tile the admin placed explicitly comes first.
        placed: remote?.order !== undefined,
        visible: remote?.visible ?? true,
      };
    })
    .filter((entry) => entry.visible)
    .sort((a, b) => a.order - b.order || Number(b.placed) - Number(a.placed))
    .map((entry) => entry.item);
}

export const EMPTY_BANNER_FORM: BannerFormValues = {
  title: '',
  subtitle: '',
  tag: '',
  periodLabel: '',
  bgColor: '#D8F275',
  imageUrl: '',
  order: '0',
  active: true,
};

export function bannerToForm(doc: BannerDoc): BannerFormValues {
  return {
    title: doc.title,
    subtitle: doc.subtitle,
    tag: doc.tag,
    periodLabel: doc.periodLabel,
    bgColor: doc.bgColor,
    imageUrl: doc.imageUrl ?? '',
    order: String(doc.order),
    active: doc.active,
  };
}

export type BannerFormErrors = Partial<Record<keyof BannerFormValues, string>>;

/** Checks the admin form; returns the document to write, or the error for each bad field. */
export function validateBannerInput(
  form: BannerFormValues,
  placement: PromoPlacement
): { ok: true; value: BannerWrite } | { ok: false; errors: BannerFormErrors } {
  const errors: BannerFormErrors = {};
  const title = form.title.trim();
  const subtitle = form.subtitle.trim();
  const tag = form.tag.trim();
  const periodLabel = form.periodLabel.trim();
  const bgColor = form.bgColor.trim();
  const imageUrl = form.imageUrl.trim();
  const order = Number(form.order.trim());

  if (!title) errors.title = 'Judul wajib diisi.';
  else if (title.length > BANNER_LIMITS.title) {
    errors.title = `Judul maksimal ${BANNER_LIMITS.title} karakter.`;
  }
  if (subtitle.length > BANNER_LIMITS.subtitle) {
    errors.subtitle = `Keterangan maksimal ${BANNER_LIMITS.subtitle} karakter.`;
  }
  if (tag.length > BANNER_LIMITS.tag) errors.tag = `Label maksimal ${BANNER_LIMITS.tag} karakter.`;
  if (periodLabel.length > BANNER_LIMITS.periodLabel) {
    errors.periodLabel = `Periode maksimal ${BANNER_LIMITS.periodLabel} karakter.`;
  }
  if (!HEX_COLOR.test(bgColor)) errors.bgColor = 'Pakai kode warna seperti #D8F275.';
  if (imageUrl && !isHttpsUrl(imageUrl)) {
    errors.imageUrl = 'Alamat gambar harus diawali https:// (maksimal 500 karakter).';
  }
  if (!form.order.trim() || !Number.isInteger(order) || order < 0 || order > BANNER_LIMITS.order) {
    errors.order = `Urutan berupa angka 0 sampai ${BANNER_LIMITS.order}.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      placement,
      title,
      subtitle,
      tag,
      periodLabel,
      bgColor: bgColor.toUpperCase(),
      imageUrl: imageUrl || null,
      order,
      active: form.active,
    },
  };
}
