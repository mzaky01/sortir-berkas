import { GAME_URL } from './game/config';
import { formatScore } from './game/rules';

export type ShareResult =
  { mode: 'kerja'; score: number; day: string } | { mode: 'latihan'; accuracy: number; filed: number };

export function shareText(result: ShareResult): string {
  if (result.mode === 'kerja') {
    return `Aku dapat skor ${formatScore(result.score)} di Sortir Berkas dan bertahan sampai ${result.day}. Coba kalahkan: ${GAME_URL}`;
  }
  return `Ketelitianku ${result.accuracy}% di latihan Sortir Berkas (${result.filed} berkas beres). Coba juga: ${GAME_URL}`;
}

/** Tautan WhatsApp berisi teks saja, tanpa nomor tujuan, jadi pemain memilih sendiri mau dikirim ke siapa. */
export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/**
 * Pakai menu bagikan bawaan HP kalau ada. Kalau tidak ada, tautan WhatsApp di tombol dibiarkan terbuka seperti biasa.
 * Mengembalikan `true` bila menu bawaan sudah menangani klik.
 */
export function handleShareClick(event: MouseEvent, text: string): boolean {
  if (typeof navigator.share !== 'function') return false;
  event.preventDefault();
  navigator.share({ text }).catch((error: unknown) => {
    if (error instanceof DOMException && error.name === 'AbortError') return;
    window.open(whatsappUrl(text), '_blank', 'noopener');
  });
  return true;
}
