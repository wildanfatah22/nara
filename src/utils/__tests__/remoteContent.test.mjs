import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  EMPTY_BANNER_FORM,
  mergeMenuIcons,
  parseBannerDoc,
  parseMenuIconDoc,
  toPromoItems,
  validateBannerInput,
} from '../../features/content/utils/remoteContent.ts';

const banner = (overrides = {}) => ({
  placement: 'dashboard',
  title: 'Cashback QRIS',
  subtitle: 'Setiap Jumat',
  tag: 'QRIS',
  periodLabel: '1-31 Des',
  bgColor: '#D8F275',
  imageUrl: null,
  order: 1,
  active: true,
  ...overrides,
});

describe('parseBannerDoc', () => {
  it('keeps a valid document and skips one with a broken field', () => {
    assert.equal(parseBannerDoc('a', banner()).title, 'Cashback QRIS');
    assert.equal(parseBannerDoc('b', banner({ bgColor: 'red' })), null);
    assert.equal(parseBannerDoc('c', banner({ imageUrl: 'http://x.test/a.png' })), null);
    assert.equal(parseBannerDoc('d', banner({ order: '1' })), null);
    assert.equal(parseBannerDoc('e', banner({ placement: 'home' })), null);
    assert.equal(parseBannerDoc('f', banner({ title: '  ' })), null);
  });
});

describe('toPromoItems', () => {
  it('shows only active banners, in order', () => {
    const docs = [
      parseBannerDoc('late', banner({ order: 5, title: 'B' })),
      parseBannerDoc('off', banner({ order: 0, active: false })),
      parseBannerDoc('first', banner({ order: 1, title: 'A' })),
    ];
    assert.deepEqual(
      toPromoItems(docs).map((item) => item.id),
      ['first', 'late']
    );
  });
});

describe('mergeMenuIcons', () => {
  const local = [
    { key: 'Transfer', label: 'Transfer', tileColor: '#71D4C5' },
    { key: 'E-Wallet', label: 'E-Wallet', tileColor: '#FFE1C6' },
    { key: 'Lifestyle', label: 'Lifestyle', tileColor: '#EEEEEE' },
  ];

  it('applies known keys, hides invisible ones, reorders, and ignores unknown keys', () => {
    const merged = mergeMenuIcons(local, [
      parseMenuIconDoc('E-Wallet', {
        label: 'Dompet',
        order: 0,
        iconUrl: 'https://cdn.test/w.png',
      }),
      parseMenuIconDoc('Lifestyle', { visible: false }),
      parseMenuIconDoc('Pinjol', { label: 'Pinjam', order: 0 }),
    ]);
    assert.deepEqual(
      merged.map((item) => [item.key, item.label, item.iconUrl]),
      [
        ['E-Wallet', 'Dompet', 'https://cdn.test/w.png'],
        ['Transfer', 'Transfer', null],
      ]
    );
  });

  it('drops a bad field but keeps the good ones', () => {
    const override = parseMenuIconDoc('Transfer', { label: 'Kirim', tileColor: 'teal' });
    assert.deepEqual(override, { key: 'Transfer', label: 'Kirim' });
  });
});

describe('validateBannerInput', () => {
  it('returns the document to write for a valid form', () => {
    const result = validateBannerInput(
      { ...EMPTY_BANNER_FORM, title: ' Promo  ', bgColor: '#d8f275', order: '2' },
      'prelogin'
    );
    assert.equal(result.ok, true);
    assert.equal(result.value.title, 'Promo');
    assert.equal(result.value.bgColor, '#D8F275');
    assert.equal(result.value.imageUrl, null);
    assert.equal(result.value.order, 2);
    assert.equal(result.value.placement, 'prelogin');
  });

  it('reports each bad field in Indonesian', () => {
    const result = validateBannerInput(
      { ...EMPTY_BANNER_FORM, title: '', bgColor: 'merah', imageUrl: 'ftp://x', order: '1.5' },
      'dashboard'
    );
    assert.equal(result.ok, false);
    assert.deepEqual(Object.keys(result.errors).sort(), ['bgColor', 'imageUrl', 'order', 'title']);
    assert.equal(result.errors.title, 'Judul wajib diisi.');
  });
});
