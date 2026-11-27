import { Component } from '@angular/core';
import { PROFILE } from '../../data/cv';

@Component({
  selector: 'app-site-footer',
  template: `
    <footer class="wrap foot">
      <p>© {{ year }} {{ profile.name }}</p>
      <div class="foot-links">
        <a [href]="profile.github" target="_blank" rel="noopener">GitHub</a>
        <a [href]="profile.linkedin" target="_blank" rel="noopener">LinkedIn</a>
        <button type="button" id="back-to-top" (click)="toTop()">Back to top ↑</button>
      </div>
    </footer>
  `,
  styles: `
    :host {
      display: block;
      border-top: 1px solid var(--line);
      color: var(--muted);
      font-size: 0.875rem;
    }
    .foot {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem 1.5rem;
      padding-block: 1.5rem;
    }
    .foot-links {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem 1.25rem;
    }
    a,
    button {
      color: inherit;
      text-decoration: none;
      background: none;
      border: 0;
      padding: 0;
      cursor: pointer;
    }
    a:hover,
    button:hover {
      color: var(--accent);
    }
  `,
})
export class SiteFooter {
  protected readonly profile = PROFILE;
  protected readonly year = new Date().getFullYear();

  protected toTop(): void {
    const reduce = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }
}
