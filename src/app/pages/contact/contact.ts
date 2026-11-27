import { Component, signal } from '@angular/core';
import { PROFILE } from '../../data/cv';
import { CopyButton } from '../../shared/copy-button/copy-button';

function valueOf(event: Event): string {
  return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
}

@Component({
  selector: 'app-contact',
  imports: [CopyButton],
  templateUrl: './contact.html',
  styleUrl: './contact.scss',
})
export class Contact {
  protected readonly profile = PROFILE;

  protected readonly name = signal('');
  protected readonly subject = signal('');
  protected readonly message = signal('');
  protected readonly error = signal('');
  protected readonly opened = signal(false);

  protected readonly valueOf = valueOf;

  /**
   * The site has no back end, so the form hands the message to the visitor's
   * own email app through a mailto: link instead of sending it anywhere.
   */
  protected send(event: Event): void {
    event.preventDefault();
    const name = this.name().trim();
    const message = this.message().trim();

    if (!name || !message) {
      this.error.set('Add your name and a message, then try again.');
      this.opened.set(false);
      return;
    }

    this.error.set('');
    const subject = this.subject().trim() || `Hello from ${name}`;
    const body = `${message}\n\n${name}`;
    window.location.href = `mailto:${this.profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    this.opened.set(true);
  }
}
