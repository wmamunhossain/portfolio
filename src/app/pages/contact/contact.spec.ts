import { TestBed } from '@angular/core/testing';
import { Contact } from './contact';

describe('Contact', () => {
  function setup() {
    TestBed.configureTestingModule({ imports: [Contact] });
    const fixture = TestBed.createComponent(Contact);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const form = el.querySelector('form') as HTMLFormElement;
    return { fixture, el, form };
  }

  it('asks for a name and message before opening the email app', () => {
    const { fixture, el, form } = setup();
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Add your name and a message',
    );
  });

  it('does not show a phone number', () => {
    const { el } = setup();
    expect(el.textContent).not.toMatch(/phone/i);
    expect(el.querySelector('a[href^="tel:"]')).toBeNull();
  });
});
