export type FolderId = 'surat' | 'kuitansi' | 'formulir' | 'laporan';
export type TargetId = FolderId | 'buang';

export type DocState = 'falling' | 'held' | 'filing';

export interface Doc {
  id: number;
  kind: FolderId;
  target: TargetId;
  title: string;
  code: string;
  showTag: boolean;
  cancelled: boolean;
  x: number;
  y: number;
  speed: number;
  age: number;
  phase: number;
  tilt: number;
  state: DocState;
  fileSlot: number;
  fileT: number;
  fromX: number;
  fromY: number;
  fromRot: number;
  sprite: HTMLCanvasElement | null;
  spriteKey: string;
}

export interface Layout {
  width: number;
  height: number;
  dpr: number;
  fieldX: number;
  fieldW: number;
  /** Batas atas area jatuh, tepat di bawah baki berkas. */
  top: number;
  /** Garis mulut map. Berkas yang melewati garis ini masuk ke map di bawahnya. */
  slotsTop: number;
  docW: number;
}
