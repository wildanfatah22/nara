import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ApiClientError } from '../../services/api/types.ts';
import { createAssistantChatStore } from '../../store/createAssistantChatStore.ts';
import {
  VOICE_PLACEHOLDER_TEXT,
  applyVoiceFailure,
  nextMessageId,
  userMessage,
} from '../../features/assistant/utils/chatMessages.ts';

/** A promise the test resolves or rejects by hand, to control when the "server" answers. */
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function reply(intentId, replyText = 'Siap!') {
  return { intentId, intentType: 'GENERAL_HELP', replyText, payload: null };
}

/** Fake API: every call is recorded and waits until the test answers it. */
function fakeApi() {
  const calls = [];
  const call = (method) => (request, signal) => {
    const pending = deferred();
    calls.push({ method, request, signal, ...pending });
    return pending.promise;
  };
  return {
    calls,
    api: {
      sendAssistantMessage: call('chat'),
      transcribeAssistantVoice: call('transcribe'),
      sendAssistantVoice: call('voice'),
    },
  };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

describe('assistant chat store', () => {
  it('answers "menu" on the device with every menu, without calling the backend', () => {
    const { api, calls } = fakeApi();
    const store = createAssistantChatStore(api);
    assert.equal(store.getState().sendMessage('menu'), true);

    assert.equal(calls.length, 0);
    assert.equal(store.getState().isThinking, false);
    const answer = store.getState().messages.at(-1);
    assert.equal(answer.response.intentType, 'NAVIGATION');
    assert.ok(answer.response.payload.shortcuts.length > 3);
  });

  it("sends the message and shows NARA's reply", async () => {
    const { api, calls } = fakeApi();
    const store = createAssistantChatStore(api);

    assert.equal(store.getState().sendMessage('  Transfer ke Budi 200rb  '), true);
    assert.equal(store.getState().isThinking, true);
    assert.equal(calls[0].request.message, 'Transfer ke Budi 200rb');
    assert.equal(calls[0].request.sessionId, store.getState().sessionId);
    assert.equal(calls[0].request.intentHint.tier0Action, 'TRANSFER');

    calls[0].resolve(reply('intent_1'));
    await flush();

    const { messages, isThinking } = store.getState();
    assert.equal(isThinking, false);
    assert.deepEqual(
      messages.map((m) => [m.sender, m.text]),
      [
        ['USER', 'Transfer ke Budi 200rb'],
        ['ASSISTANT', 'Siap!'],
      ]
    );
  });

  it('refuses a new message while NARA is answering, so no question goes unanswered', async () => {
    const { api, calls } = fakeApi();
    const store = createAssistantChatStore(api);

    store.getState().sendMessage('Cek progres quest aku');
    assert.equal(store.getState().sendMessage('Isi OVO 100rb'), false);
    assert.equal(store.getState().sendVoiceMessage({ audioUri: 'file://a.m4a' }), false);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].signal.aborted, false);

    calls[0].resolve(reply('intent_1'));
    await flush();
    assert.equal(store.getState().messages.at(-1).text, 'Siap!');
    assert.equal(store.getState().sendMessage('Isi OVO 100rb'), true);
  });

  it('offers "Coba lagi" after a temporary failure and resends the same request', async () => {
    const { api, calls } = fakeApi();
    const store = createAssistantChatStore(api);

    store.getState().sendMessage('Bulan ini habis berapa buat makan?');
    calls[0].reject(new ApiClientError('Koneksi terputus.', 0, 'NETWORK_ERROR'));
    await flush();

    const notice = store.getState().messages.at(-1);
    assert.equal(notice.text, 'Koneksi terputus.');
    assert.ok(notice.retry);

    store.getState().retryMessage(notice.id);
    assert.ok(!store.getState().messages.some((m) => m.id === notice.id));
    assert.deepEqual(calls[1].request, calls[0].request);

    calls[1].resolve(reply('intent_2', 'Rp1.250.000 buat makan.'));
    await flush();
    assert.deepEqual(
      store.getState().messages.map((m) => m.text),
      ['Bulan ini habis berapa buat makan?', 'Rp1.250.000 buat makan.']
    );
  });

  it('does not offer a retry when resending cannot help', async () => {
    const { api, calls } = fakeApi();
    const store = createAssistantChatStore(api);

    store.getState().sendMessage('x'.repeat(10));
    calls[0].reject(new ApiClientError('Pesan terlalu panjang.', 400, 'VALIDATION_ERROR'));
    await flush();
    assert.equal(store.getState().messages.at(-1).retry, undefined);
  });

  it('starts a fresh conversation on reset and ignores the old answer', async () => {
    const { api, calls } = fakeApi();
    const store = createAssistantChatStore(api);
    const firstSession = store.getState().sessionId;

    store.getState().sendMessage('Isi OVO 100rb');
    store.getState().resetChat();
    assert.equal(calls[0].signal.aborted, true);

    calls[0].resolve(reply('late'));
    await flush();

    const state = store.getState();
    assert.deepEqual(state.messages, []);
    assert.equal(state.isThinking, false);
    assert.notEqual(state.sessionId, firstSession);
  });

  it("shows the transcript first, then NARA's answer, for a voice command", async () => {
    const { api, calls } = fakeApi();
    const store = createAssistantChatStore(api);

    store.getState().sendVoiceMessage({ audioUri: 'file://a.m4a', durationSec: 4 });
    const voiceBubble = store.getState().messages[0];
    assert.equal(voiceBubble.text, VOICE_PLACEHOLDER_TEXT);
    assert.equal(voiceBubble.isVoice, true);
    assert.equal(voiceBubble.voiceDurationSec, 4);

    calls[0].resolve({ transcript: ' isi ovo seratus ribu ' });
    await flush();
    assert.equal(store.getState().messages[0].text, 'isi ovo seratus ribu');
    assert.equal(calls[1].method, 'chat');
    assert.equal(calls[1].request.message, 'isi ovo seratus ribu');

    calls[1].resolve(reply('intent_v'));
    await flush();
    assert.equal(store.getState().messages.at(-1).text, 'Siap!');
    assert.equal(store.getState().isThinking, false);
  });

  it('falls back to the one-step voice endpoint on older backends', async () => {
    const { api, calls } = fakeApi();
    const store = createAssistantChatStore(api);

    store.getState().sendVoiceMessage({ audioUri: 'file://a.m4a' });
    calls[0].reject(new ApiClientError('Not found', 404, 'NOT_FOUND'));
    await flush();
    assert.equal(calls[1].method, 'voice');

    calls[1].resolve({ transcript: 'cek quest', assistant: reply('intent_legacy') });
    await flush();
    assert.deepEqual(
      store.getState().messages.map((m) => m.text),
      ['cek quest', 'Siap!']
    );
  });

  it('explains a failed voice command and keeps the bubble readable', async () => {
    const { api, calls } = fakeApi();
    const store = createAssistantChatStore(api);

    store.getState().sendVoiceMessage({ audioUri: 'file://a.m4a' });
    calls[0].reject(new ApiClientError('timeout', 0, 'TIMEOUT'));
    await flush();

    const [bubble, notice] = store.getState().messages;
    assert.equal(bubble.text, 'Pesan suara belum terkirim');
    assert.equal(notice.sender, 'ASSISTANT');
    assert.equal(store.getState().isThinking, false);
  });
});

describe('chat message helpers', () => {
  it('never reuses an id, even within the same millisecond', () => {
    const ids = new Set(Array.from({ length: 50 }, () => nextMessageId('usr')));
    assert.equal(ids.size, 50);
  });

  it('keeps a recognised transcript when a voice command fails later', () => {
    const voice = { ...userMessage('transfer ke budi', { durationSec: 3 }) };
    const placeholder = { ...userMessage(VOICE_PLACEHOLDER_TEXT, {}) };
    const feedback = { userBubbleText: 'Koneksi terputus', assistantReplyText: 'Coba lagi ya.' };

    assert.equal(applyVoiceFailure([voice], voice.id, feedback)[0].text, 'transfer ke budi');
    const failed = applyVoiceFailure([placeholder], placeholder.id, feedback);
    assert.equal(failed[0].text, 'Koneksi terputus');
    assert.equal(failed[1].text, 'Coba lagi ya.');
  });
  it('answers a Wrapped request on the device with a chip that opens Wrapped', () => {
    const { api, calls } = fakeApi();
    const store = createAssistantChatStore(api);

    assert.equal(store.getState().sendMessage('lihat wrapped aku dong'), true);
    assert.equal(calls.length, 0);
    assert.equal(store.getState().isThinking, false);

    const [user, nara] = store.getState().messages;
    assert.equal(user.text, 'lihat wrapped aku dong');
    assert.equal(nara.sender, 'ASSISTANT');
    assert.deepEqual(
      nara.followUps.map((chip) => chip.target),
      ['WRAPPED']
    );
  });

  it('opens Wrapped from a voice transcript without asking the assistant', async () => {
    const { api, calls } = fakeApi();
    const store = createAssistantChatStore(api);

    store.getState().sendVoiceMessage({ audioUri: 'file://a.m4a', durationSec: 2 });
    calls[0].resolve({ transcript: 'Buka kilas balik bulan ini' });
    await flush();

    assert.equal(calls.length, 1);
    assert.equal(store.getState().isThinking, false);
    assert.equal(store.getState().messages.at(-1).followUps[0].target, 'WRAPPED');
  });

  it('still sends "rekap bulan ini" to the backend', () => {
    const { api, calls } = fakeApi();
    const store = createAssistantChatStore(api);

    store.getState().sendMessage('rekap bulan ini');
    assert.equal(calls.length, 1);
  });
});

describe('appendSuccess', () => {
  it('marks only the draft card of that intent as done and adds the success note', async () => {
    const { api, calls } = fakeApi();
    const store = createAssistantChatStore(api);
    store.getState().sendMessage('transfer ke siti 200rb');
    calls[0].resolve(reply('intent_a'));
    await calls[0].promise;
    await new Promise((r) => setImmediate(r));
    store.getState().sendMessage('transfer ke andi 50rb');
    calls[1].resolve(reply('intent_b'));
    await calls[1].promise;
    await new Promise((r) => setImmediate(r));

    store.getState().appendSuccess('Transfer berhasil.', 'intent_a');
    store.getState().appendSuccess('Top-up berhasil.');

    const byIntent = (id) => store.getState().messages.find((m) => m.response?.intentId === id);
    assert.equal(byIntent('intent_a').draftDone, true);
    assert.equal(byIntent('intent_b').draftDone, undefined);
    const notes = store.getState().messages.filter((m) => m.tone === 'success');
    assert.deepEqual(
      notes.map((m) => m.text),
      ['Transfer berhasil.', 'Top-up berhasil.']
    );
  });
});
