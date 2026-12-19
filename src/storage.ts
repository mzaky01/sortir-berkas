const KEYS = {
  best: 'sortir-berkas:best',
  muted: 'sortir-berkas:muted',
  tutorial: 'sortir-berkas:tutorial-done',
} as const;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Mode privat atau penyimpanan penuh: abaikan saja.
  }
}

export const storage = {
  get best(): number {
    return Number(read(KEYS.best)) || 0;
  },
  set best(value: number) {
    write(KEYS.best, String(Math.floor(value)));
  },
  get muted(): boolean {
    return read(KEYS.muted) === '1';
  },
  set muted(value: boolean) {
    write(KEYS.muted, value ? '1' : '0');
  },
  get tutorialDone(): boolean {
    return read(KEYS.tutorial) === '1';
  },
  set tutorialDone(value: boolean) {
    write(KEYS.tutorial, value ? '1' : '0');
  },
};
