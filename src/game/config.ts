import type { FolderId, TargetId } from './types';

/** Lama satu hari kerja dalam detik nyata. */
export const DAY_LENGTH = 45;
export const MAX_STRIKES = 3;
export const PERFECT_BONUS = 50;
export const BASE_POINTS = 10;
export const WORK_START = 8 * 60;
export const WORK_END = 17 * 60;

export interface TargetStyle {
  label: string;
  color: string;
  shade: string;
}

export const TARGETS: Record<TargetId, TargetStyle> = {
  surat: { label: 'Surat', color: '#2f6fd6', shade: '#1f4c9a' },
  kuitansi: { label: 'Kuitansi', color: '#f0b429', shade: '#b98516' },
  formulir: { label: 'Formulir', color: '#2e9e5b', shade: '#1d6c3d' },
  laporan: { label: 'Laporan', color: '#d6453d', shade: '#992b25' },
  buang: { label: 'Buang', color: '#4a4d54', shade: '#2b2d32' },
};

export const TITLES: Record<FolderId, string[]> = {
  surat: ['Surat Undangan', 'Surat Tugas', 'Surat Edaran', 'Surat Keterangan', 'Surat Pengantar'],
  kuitansi: ['Kuitansi', 'Nota Pembelian', 'Bukti Transfer', 'Bukti Kas Keluar', 'Tanda Terima Uang'],
  formulir: ['Formulir Cuti', 'Formulir Izin', 'Formulir Lembur', 'Formulir Pendaftaran', 'Formulir Reimburse'],
  laporan: ['Laporan Harian', 'Laporan Bulanan', 'Laporan Kegiatan', 'Rekap Absensi', 'Notulen Rapat'],
};

export interface DayPlan {
  name: string;
  targets: TargetId[];
  /** Peluang berkas datang tanpa warna pojok. */
  hideTagChance: number;
  /** Peluang berkas berstempel BATAL (hanya jika ada penghancur). */
  cancelChance: number;
  /** Detik yang dibutuhkan berkas untuk jatuh dari baki ke map, awal dan akhir hari. */
  fallTime: [number, number];
  /** Jeda antar berkas, awal dan akhir hari. */
  spawnEvery: [number, number];
  newTarget: TargetId | null;
  memo: string;
}

export const DAYS: DayPlan[] = [
  {
    name: 'Senin',
    targets: ['surat', 'kuitansi'],
    hideTagChance: 0,
    cancelChance: 0,
    fallTime: [8.5, 7],
    spawnEvery: [2.6, 1.9],
    newTarget: null,
    memo: 'Selamat datang di meja administrasi, Dek. Hari ini pegang dua map dulu: Surat dan Kuitansi. Lihat warna pojok berkasnya.',
  },
  {
    name: 'Selasa',
    targets: ['surat', 'kuitansi', 'formulir'],
    hideTagChance: 0,
    cancelChance: 0,
    fallTime: [7.6, 6.2],
    spawnEvery: [2.2, 1.6],
    newTarget: 'formulir',
    memo: 'Formulir cuti dan izin mulai masuk ke mejamu. Taruh di map hijau ya.',
  },
  {
    name: 'Rabu',
    targets: ['surat', 'kuitansi', 'formulir', 'laporan'],
    hideTagChance: 0,
    cancelChance: 0,
    fallTime: [6.8, 5.6],
    spawnEvery: [1.9, 1.45],
    newTarget: 'laporan',
    memo: 'Akhir bulan, laporan mulai berdatangan. Map merah khusus Laporan.',
  },
  {
    name: 'Kamis',
    targets: ['surat', 'kuitansi', 'formulir', 'laporan'],
    hideTagChance: 0.5,
    cancelChance: 0,
    fallTime: [6.4, 5.2],
    spawnEvery: [1.8, 1.35],
    newTarget: null,
    memo: 'Printer warna lagi rusak. Sebagian berkas datang tanpa warna, jadi baca judulnya baik-baik.',
  },
  {
    name: 'Jumat',
    targets: ['surat', 'kuitansi', 'formulir', 'laporan', 'buang'],
    hideTagChance: 0.3,
    cancelChance: 0.16,
    fallTime: [6, 4.8],
    spawnEvery: [1.7, 1.25],
    newTarget: 'buang',
    memo: 'Ada berkas yang dibatalkan. Kalau ada cap BATAL, masukkan ke penghancur kertas.',
  },
];

export const OVERTIME_MEMO = 'Berkas belum habis, Dek. Kita lembur sebentar ya. Makin malam makin cepat datangnya.';

export const PRAISE = ['Mantap, Dek!', 'Rapi kali!', 'Nah, gitu.', 'Cepat juga kau, Dek.', 'Lanjutkan!'];
export const SCOLD = [
  'Dek, itu bukan mapnya.',
  'Teliti sikit, Dek!',
  'Lho, kok di situ?',
  'Baca dulu judulnya, Dek.',
  'Aduh, salah map lagi.',
];

/** Mode latihan: semua berkas tanpa warna, tanpa teguran, kesalahan dirangkum di akhir. */
export const PRACTICE_PLAN: DayPlan = {
  name: 'Latihan',
  targets: ['surat', 'kuitansi', 'formulir', 'laporan'],
  hideTagChance: 1,
  cancelChance: 0,
  fallTime: [7.2, 5.6],
  spawnEvery: [2, 1.5],
  newTarget: null,
  memo: 'Semua berkas datang tanpa warna, jadi baca judulnya. Tidak ada teguran. Kesalahanmu dicatat dan dirangkum di akhir.',
};

export const GAME_URL = 'https://mzaky01.github.io/sortir-berkas/';
