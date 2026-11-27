import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { copyText } from '../../core/clipboard';

type CopyState = 'idle' | 'copied' | 'failed';

const LABELS: Record<CopyState, string> = {
  idle: 'Copy',
  copied: 'Copied',
  failed: 'Copy failed',
};

@Component({
  selector: 'app-copy-button',
  template: `<button
    type="button"
    class="pill"
    [attr.id]="buttonId()"
    [attr.aria-label]="ariaLabel()"
    (click)="copy()"
  >
    {{ label() }}
  </button>`,
})
export class CopyButton {
  readonly text = input.required<string>();
  readonly buttonId = input<string>();
  readonly ariaLabel = input<string>();

  protected readonly state = signal<CopyState>('idle');
  protected readonly label = computed(() => LABELS[this.state()]);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected async copy(): Promise<void> {
    const ok = await copyText(this.text());
    this.state.set(ok ? 'copied' : 'failed');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.state.set('idle'), 1800);
  }
}
