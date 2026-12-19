import type { HudState } from '../game/game';
import { formatScore } from '../game/rules';
import { $ } from './dom';

export class Hud {
  private readonly root = $('hud');
  private readonly day = $('hud-day');
  private readonly clock = $('hud-clock');
  private readonly score = $('hud-score');
  private readonly mult = $('hud-mult');
  private readonly strikes = Array.from($('hud-strikes').children) as HTMLElement[];
  private readonly toastEl = $('toast');
  private toastTimer = 0;
  private lastMult = 1;

  set visible(value: boolean) {
    this.root.hidden = !value;
  }

  /** Mode latihan tidak memakai teguran, jadi penandanya disembunyikan. */
  set showStrikes(value: boolean) {
    $('hud-strikes').hidden = !value;
  }

  update(state: HudState): void {
    this.day.textContent = state.day;
    this.clock.textContent = state.clock;
    this.score.textContent = formatScore(state.score);
    this.mult.hidden = state.multiplier <= 1;
    this.mult.textContent = `x${state.multiplier}`;
    if (state.multiplier > this.lastMult && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.mult.animate([{ scale: '1' }, { scale: '1.3' }, { scale: '1' }], { duration: 350, easing: 'ease-out' });
    }
    this.lastMult = state.multiplier;
    this.strikes.forEach((el, i) => el.classList.toggle('used', i < state.strikes));
    $('hud-strikes').setAttribute('aria-label', `Teguran ${state.strikes} dari ${this.strikes.length}`);
  }

  toast(text: string, tone: 'good' | 'bad'): void {
    this.toastEl.textContent = text;
    this.toastEl.classList.toggle('bad', tone === 'bad');
    this.toastEl.classList.add('show');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('show');
    }, 1500);
  }

  clearToast(): void {
    window.clearTimeout(this.toastTimer);
    this.toastEl.classList.remove('show');
  }
}
