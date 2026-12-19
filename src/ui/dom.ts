type ElementType<T extends HTMLElement> = abstract new () => T;

export function $(id: string): HTMLElement;
export function $<T extends HTMLElement>(id: string, type: ElementType<T>): T;
export function $(id: string, type: ElementType<HTMLElement> = HTMLElement): HTMLElement {
  const el = document.getElementById(id);
  if (!(el instanceof type)) throw new Error(`Elemen #${id} tidak ditemukan`);
  return el;
}

const SCREENS = ['title', 'memo', 'recap', 'over', 'practice', 'pause'] as const;
export type ScreenName = (typeof SCREENS)[number];

export function showScreen(name: ScreenName | null): void {
  for (const screen of SCREENS) $(`screen-${screen}`).hidden = screen !== name;
  if (name) {
    const button = document.querySelector<HTMLButtonElement>(`#screen-${name} .btn`);
    button?.focus({ preventScroll: true });
  }
}
