import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ProjectDetail } from './project-detail';

describe('ProjectDetail', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ProjectDetail],
      providers: [provideRouter([])],
    });
  });

  function render(slug: string): HTMLElement {
    const fixture = TestBed.createComponent(ProjectDetail);
    fixture.componentRef.setInput('slug', slug);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the project and links to the next one', () => {
    const el = render('international-tax-platform');
    expect(el.querySelector('h1')?.textContent).toContain('International Tax Platform');
    expect(el.querySelectorAll('.features li').length).toBeGreaterThan(0);
    expect(el.querySelector('.next-name')?.textContent).toContain('BEPS Action Manager');
  });

  it('shows a not-found message for an unknown slug', () => {
    const el = render('does-not-exist');
    expect(el.querySelector('h1')?.textContent).toContain('No project at this address');
  });
});
