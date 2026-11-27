import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="page wrap">
      <header class="page-head">
        <p class="verdict">Wrong answer</p>
        <h1>Wrong answer on test 404</h1>
        <p class="lead">
          There's no page at this address. The link may be out of date or have a typo.
        </p>
        <div class="cta">
          <a class="btn primary" routerLink="/">Go to the home page</a>
          <a class="btn" routerLink="/projects">See projects</a>
        </div>
      </header>
    </section>
  `,
  styles: `
    .verdict {
      justify-self: start;
      padding: 0.2rem 0.55rem;
      border-radius: 5px;
      background: var(--bad-soft);
      color: var(--bad);
      font: 500 0.8125rem var(--font-mono);
    }
  `,
})
export class NotFound {}
