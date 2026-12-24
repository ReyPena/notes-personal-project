import { Component, effect, inject, Service, signal } from '@angular/core';
import type { CodeThemeId } from './code-themes';

const STORAGE_KEY = 'code-theme';
const options: { id: CodeThemeId; name: string }[] = [
  { id: 'seti', name: 'Seti' },
  { id: 'monokai', name: 'Monokai' },
  { id: 'rubyblue', name: 'Ruby Blue' },
];

/** The code theme this browser last used. */
@Service()
export class CodeTheme {
  readonly current = signal<CodeThemeId>(
    options.find(({ id }) => id === localStorage.getItem(STORAGE_KEY))?.id ?? 'seti',
  );

  constructor() {
    effect(() => localStorage.setItem(STORAGE_KEY, this.current()));
  }
}

@Component({
  selector: 'app-theme-picker',
  template: `
    <fieldset>
      <legend>Code theme</legend>
      @for (option of options; track option.id) {
        <label>
          <input
            type="radio"
            name="code-theme"
            [checked]="theme.current() === option.id"
            (change)="theme.current.set(option.id)"
          />
          {{ option.name }}
        </label>
      }
    </fieldset>
  `,
  styles: `
    fieldset {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 1rem;
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      float: left;
      margin-right: 1rem;
      padding: 0;
      font-weight: 600;
    }
    label {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      cursor: pointer;
    }
    @media (max-width: 40rem) {
      legend {
        float: none;
      }
    }
    input {
      accent-color: var(--blue);
    }
  `,
})
export class ThemePicker {
  protected readonly theme = inject(CodeTheme);
  protected readonly options = options;
}
