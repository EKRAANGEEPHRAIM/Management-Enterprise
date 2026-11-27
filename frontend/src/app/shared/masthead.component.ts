import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Titre de Kora, composé comme le nom d'un journal :
 * « Kora » en grand caractère à empattements, souligné d'un filet rouge d'imprimerie.
 */
@Component({
  selector: 'app-masthead',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex flex-col leading-none' },
  template: `
    <span class="font-[family-name:var(--font-display)] font-extrabold tracking-tight text-ink"
      [style.font-size.rem]="size()">Kora</span>
    <span class="mt-1 block h-[3px] bg-press" [style.width.%]="100"></span>
    @if (tagline()) {
      <span class="kicker mt-1.5 text-[0.6rem] text-muted">Le rapport du vendredi</span>
    }
  `,
})
export class MastheadComponent {
  /** Taille du mot « Kora », en rem */
  readonly size = input(1.6);
  readonly tagline = input(true);
}
