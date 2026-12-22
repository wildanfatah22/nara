import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MENU_SHORTCUT_TARGETS,
  allMenuShortcuts,
  isMenuListRequest,
  matchMenuShortcutReply,
  resolveShortcutTarget,
} from '../../features/assistant/utils/menuShortcuts.ts';

describe('menu shortcuts', () => {
  it('maps each shortcut id to a screen, and drops unknown ids', () => {
    assert.deepEqual(resolveShortcutTarget('CREDIT_CARD'), {
      route: 'AllAccounts',
      params: { initialTab: 'CREDIT_CARD' },
    });
    assert.equal(resolveShortcutTarget('TRANSACTION_HISTORY').route, 'TransactionHistory');
    assert.equal(resolveShortcutTarget('SOMETHING_NEW'), null);
    assert.equal(resolveShortcutTarget('toString'), null);
  });

  it('returns a button for a menu the user cannot find', () => {
    const reply = matchMenuShortcutReply('kartu kreditku di mana?');
    assert.deepEqual(reply.shortcuts, [{ id: 'CREDIT_CARD', label: 'Kartu Kredit' }]);
    assert.match(reply.replyText, /menu yang kamu cari/);
  });

  it('every available menu has a screen', () => {
    for (const message of ['portofolio', 'riwayat', 'atur rekap', 'qris', 'poin', 'wrapped', 'profil', 'pensiun', 'daftar penerima', 'tambah penerima']) {
      const reply = matchMenuShortcutReply(message);
      assert.ok(reply && reply.shortcuts.length > 0, message);
      for (const s of reply.shortcuts) assert.ok(MENU_SHORTCUT_TARGETS[s.id], s.id);
    }
  });

  it('answers honestly for coming-soon menus, without buttons', () => {
    const reply = matchMenuShortcutReply('virtual account ada di menu mana?');
    assert.deepEqual(reply.shortcuts, []);
    assert.match(reply.replyText, /Fitur Virtual Account belum tersedia/);
  });

  it('ignores unrelated messages and caps buttons at 3', () => {
    assert.equal(matchMenuShortcutReply('cuaca hari ini gimana'), null);
    assert.equal(matchMenuShortcutReply('java itu apa'), null);
    const many = matchMenuShortcutReply('kartu kredit, saldo saya, portofolio, pensiun');
    assert.equal(many.shortcuts.length, 3);
  });
});

describe('menu list request', () => {
  it('catches "menu" phrasings but leaves specific menu questions to the matcher', () => {
    for (const text of ['menu', 'Menu', 'lihat menu', 'semua menu', 'ada menu apa aja?', 'menu dong']) {
      assert.equal(isMenuListRequest(text), true, text);
    }
    for (const text of ['menu kartu kredit di mana', 'kartu kreditku di mana?', 'transfer ke menu 50rb']) {
      assert.equal(isMenuListRequest(text), false, text);
    }
  });

  it('lists only menus that open a real screen', () => {
    const ids = allMenuShortcuts().map((item) => item.id);
    assert.ok(ids.length > 3);
    assert.ok(ids.every((id) => resolveShortcutTarget(id)));
    assert.ok(!ids.includes('TAPCASH'));
  });
});
