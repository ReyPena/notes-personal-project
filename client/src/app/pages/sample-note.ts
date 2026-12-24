import { Component } from '@angular/core';
import type { Block } from '../core/library';
import { ThemePicker } from '../editors/theme-picker';
import { NoteContent } from './note-content';

/** The note on the home page. It is shown exactly as a saved note would be. */
@Component({
  selector: 'app-sample-note',
  imports: [NoteContent, ThemePicker],
  template: `
    <article class="sheet">
      <div class="sheet-row title">
        <span></span>
        <div>
          <h2>Why my cards would not center</h2>
          <app-theme-picker />
        </div>
      </div>
      <app-note-content [blocks]="blocks" />
    </article>
  `,
  styles: `
    .title {
      margin-bottom: 1.5rem;
    }
    h2 {
      margin-bottom: 0.75rem;
      font-size: clamp(1.5rem, 1.2rem + 1.4vw, 2.125rem);
    }
  `,
})
export class SampleNote {
  protected readonly blocks: Block[] = [
    {
      language: 'text',
      text:
        '<p>Setting <code>margin: auto</code> only centers a block that has a width. ' +
        'With grid the <strong>parent</strong> does the centering, so the card can be any size.</p>',
    },
    {
      language: 'css',
      text: '.stage {\n  display: grid;\n  place-items: center;\n  min-height: 100vh;\n}',
    },
    { language: 'text', text: '<p>To try it with a few cards at once:</p>' },
    {
      language: 'javascript',
      text:
        "const stage = document.querySelector('.stage');\n\n" +
        "for (const title of ['HTML', 'CSS', 'JavaScript']) {\n" +
        "  const card = document.createElement('article');\n" +
        '  card.textContent = title; // text only, never innerHTML\n' +
        '  stage.append(card);\n}',
    },
  ];
}
