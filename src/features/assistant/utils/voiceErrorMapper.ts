import { ApiClientError } from '@/services/api/types';

export interface VoiceErrorFeedback {
  userBubbleText: string;
  assistantReplyText: string;
}

/**
 * Drops the explicit Content-Type for FormData so React Native's XMLHttpRequest sets the
 * multipart/form-data header with the right boundary.
 */
export function stripContentTypeForFormData(
  data: unknown,
  headers?: {
    delete?: (headerName: string) => unknown;
    [key: string]: unknown;
  }
): void {
  if (!headers || typeof FormData === 'undefined' || !(data instanceof FormData)) {
    return;
  }
  if (typeof headers.delete === 'function') {
    headers.delete('Content-Type');
    headers.delete('content-type');
  } else {
    delete headers['Content-Type'];
    delete headers['content-type'];
  }
}

/** Specific user and assistant messages for each backend/network STT failure. */
export function formatVoiceErrorFeedback(
  err: unknown,
  simulatedTranscript?: string
): VoiceErrorFeedback {
  const sim = simulatedTranscript?.trim();
  if (err instanceof ApiClientError) {
    // Voice endpoints missing on the server (STT switched off): the server text is a generic
    // English "not found", so answer in our own words.
    if (err.status === 404 || err.status === 501) {
      return {
        userBubbleText: sim || 'Fitur suara sedang dinonaktifkan',
        assistantReplyText:
          'Fitur perintah suara sedang dinonaktifkan sementara. Ketik perintahmu langsung di chat, ya.',
      };
    }
    switch (err.code) {
      case 'FEATURE_MAINTENANCE':
        return {
          userBubbleText: sim || 'Layanan transkripsi suara belum aktif',
          assistantReplyText:
            err.message ||
            'Layanan transkripsi suara belum aktif di server. Kamu tetap bisa mengetik perintah langsung di chat.',
        };
      case 'AUDIO_TOO_LARGE':
        return {
          userBubbleText: sim || 'Rekaman suara terlalu besar',
          assistantReplyText:
            err.message ||
            'Ukuran rekaman suara terlalu besar (maksimal 5 MB). Coba rekam lebih singkat, ya.',
        };
      case 'VALIDATION_ERROR':
        return {
          userBubbleText: sim || 'Audio suara tidak terbaca',
          assistantReplyText:
            err.message ||
            'Suara belum terdengar jelas atau format audio tidak didukung. Silakan rekam ulang.',
        };
      case 'NETWORK_ERROR':
        return {
          userBubbleText: sim || 'Koneksi pesan suara terputus',
          assistantReplyText:
            'Gagal mengunggah rekaman suara ke server. Periksa koneksi Wi-Fi/jaringan atau status backend.',
        };
      case 'TIMEOUT':
        return {
          userBubbleText: sim || 'Pesan suara belum terkirim',
          assistantReplyText:
            'Server butuh waktu terlalu lama memproses rekamanmu. Coba rekam ulang dengan kalimat yang lebih singkat.',
        };
      case 'UNAUTHORIZED':
        return {
          userBubbleText: sim || 'Sesi berakhir saat mengirim suara',
          assistantReplyText: err.message || 'Sesi login berakhir. Silakan masuk kembali.',
        };
      case 'RATE_LIMITED':
        return {
          userBubbleText: sim || 'Terlalu banyak permintaan suara',
          assistantReplyText: err.message || 'Mohon tunggu sebentar sebelum merekam ulang.',
        };
      default:
        return {
          userBubbleText: sim || 'Perintah suara tidak dapat diproses',
          assistantReplyText:
            err.message ||
            'Maaf, audio perintah suara gagal diproses. Coba rekam ulang beberapa saat lagi.',
        };
    }
  }

  return {
    userBubbleText: sim || 'Perintah suara tidak dapat diproses',
    assistantReplyText:
      err instanceof Error && err.message
        ? err.message
        : 'Maaf, audio perintah suara gagal diproses. Coba rekam ulang beberapa saat lagi.',
  };
}
