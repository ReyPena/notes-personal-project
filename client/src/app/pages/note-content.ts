import { Component, input } from '@angular/core';
import { type Block, languageNames } from '../core/library';
import { CodeEditor } from '../editors/code-editor';
import { RichText } from '../editors/rich-text';

@Component({
  selector: 'app-note-content',
  imports: [CodeEditor, RichText],
  template: `
    @for (block of blocks(); track $index) {
      <div class="sheet-row">
        <!-- Text explains itself; snippets say which language they are in. -->
        <span class="kind">{{ block.language === 'text' ? '' : names[block.language] }}</span>
        <div>
          @if (block.language === 'text') {
            <app-rich-text [value]="block.text" [readonly]="true" />
          } @else {
            <app-code-editor [value]="block.text" [language]="block.language" [readonly]="true" />
          }
        </div>
      </div>
    }
  `,
  styles: `
    .sheet-row + .sheet-row {
      margin-top: 1.5rem;
    }
    .kind {
      padding-top: 0.625rem;
      color: var(--soft-ink);
      font-weight: 600;
    }
    .kind:empty {
      padding-block: 0;
    }
  `,
})
export class NoteContent {
  readonly blocks = input.required<Block[]>();
  protected readonly names = languageNames;
}
