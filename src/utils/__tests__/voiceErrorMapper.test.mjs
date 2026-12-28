import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ApiClientError } from '@/services/api/types';
import {
  formatVoiceErrorFeedback,
  stripContentTypeForFormData,
} from '@/features/assistant/utils/voiceErrorMapper';

describe('voiceErrorMapper', () => {
  it('strips explicit Content-Type header for FormData across AxiosHeaders and plain objects', () => {
    const fd = new FormData();
    fd.append('sessionId', 'ses_1');

    const deletedKeys = [];
    const axiosLikeHeaders = {
      'Content-Type': 'application/json',
      delete(name) {
        deletedKeys.push(name);
      },
    };
    stripContentTypeForFormData(fd, axiosLikeHeaders);
    assert.deepEqual(deletedKeys, ['Content-Type', 'content-type']);

    const plainHeaders = {
      'Content-Type': 'application/json',
      'X-Device-Id': 'dev_1',
    };
    stripContentTypeForFormData(fd, plainHeaders);
    assert.equal('Content-Type' in plainHeaders, false);
    assert.equal(plainHeaders['X-Device-Id'], 'dev_1');

    const jsonHeaders = { 'Content-Type': 'application/json' };
    stripContentTypeForFormData({ message: 'halo' }, jsonHeaders);
    assert.equal(jsonHeaders['Content-Type'], 'application/json');
  });

  it('answers in Indonesian when the server has no voice endpoint (STT disabled)', () => {
    const missing = new ApiClientError('Resource or endpoint not found.', 404, 'NOT_FOUND');
    const feedback = formatVoiceErrorFeedback(missing);
    assert.equal(feedback.userBubbleText, 'Fitur suara sedang dinonaktifkan');
    assert.match(feedback.assistantReplyText, /Ketik perintahmu langsung di chat/);
    assert.doesNotMatch(feedback.assistantReplyText, /not found/i);

    const withSim = formatVoiceErrorFeedback(missing, '  transfer 50rb ke budi ');
    assert.equal(withSim.userBubbleText, 'transfer 50rb ke budi');
  });

  it('maps backend FEATURE_MAINTENANCE, VALIDATION_ERROR, and NETWORK_ERROR clearly', () => {
    const disabledStt = new ApiClientError(
      'Provider STT dalam mode disabled/offline. Silakan ketik perintah di chat.',
      503,
      'FEATURE_MAINTENANCE'
    );
    const maintFeedback = formatVoiceErrorFeedback(disabledStt);
    assert.equal(maintFeedback.userBubbleText, 'Layanan transkripsi suara belum aktif');
    assert.match(maintFeedback.assistantReplyText, /disabled\/offline/i);

    const silentAudio = new ApiClientError(
      'Suara tidak terdengar jelas. Silakan rekam ulang.',
      400,
      'VALIDATION_ERROR'
    );
    const valFeedback = formatVoiceErrorFeedback(silentAudio);
    assert.equal(valFeedback.userBubbleText, 'Audio suara tidak terbaca');
    assert.match(valFeedback.assistantReplyText, /rekam ulang/i);

    const netErr = new ApiClientError('Koneksi terputus.', 0, 'NETWORK_ERROR');
    const netFeedback = formatVoiceErrorFeedback(netErr);
    assert.equal(netFeedback.userBubbleText, 'Koneksi pesan suara terputus');
    assert.match(netFeedback.assistantReplyText, /jaringan/i);

    const tooLarge = new ApiClientError(
      'Ukuran rekaman suara terlalu besar (maksimal 5 MB). Coba rekam lebih singkat, ya.',
      400,
      'AUDIO_TOO_LARGE'
    );
    const largeFeedback = formatVoiceErrorFeedback(tooLarge);
    assert.equal(largeFeedback.userBubbleText, 'Rekaman suara terlalu besar');
    assert.match(largeFeedback.assistantReplyText, /5 MB/);
  });
});
