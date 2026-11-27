import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { LandingComponent } from './features/landing/landing.component';
import { MastheadComponent } from './shared/masthead.component';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });
});

describe('Identité « rapport du vendredi »', () => {
  it('le titre de Kora porte son sous-titre, sauf quand on le masque', async () => {
    await TestBed.configureTestingModule({ imports: [MastheadComponent] }).compileComponents();
    const fixture = TestBed.createComponent(MastheadComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Kora');
    expect(el.textContent).toContain('Le rapport du vendredi');

    fixture.componentRef.setInput('tagline', false);
    await fixture.whenStable();
    expect(el.textContent).not.toContain('Le rapport du vendredi');
  });

  it('la une présente le rapport et mène à la démo', async () => {
    await TestBed.configureTestingModule({
      imports: [LandingComponent],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
    const fixture = TestBed.createComponent(LandingComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('h1')?.textContent).toContain('point du vendredi');
    const demoLinks = [...el.querySelectorAll('a')].filter((a) => a.getAttribute('href')?.includes('demo=1'));
    expect(demoLinks.length).toBeGreaterThanOrEqual(2);
    expect(el.querySelectorAll('.stamp-late').length).toBeGreaterThan(0);
  });
});
