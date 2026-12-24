import {
  afterNextRender,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  untracked,
} from '@angular/core';
import { indentWithTab } from '@codemirror/commands';
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { type CodeLanguage, languageNames } from '../core/library';
import { codeThemes } from './code-themes';
import { CodeTheme } from './theme-picker';

const languages = { html, css, javascript };

@Component({
  selector: 'app-code-editor',
  template: '',
  styles: `
    :host {
      display: block;
      overflow: hidden;
      border-radius: 4px;
    }
  `,
})
export class CodeEditor {
  readonly value = model('');
  readonly language = input.required<CodeLanguage>();
  readonly readonly = input(false);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const theme = inject(CodeTheme);
    const themeSlot = new Compartment();
    let view: EditorView | undefined;

    afterNextRender(() => {
      const readonly = this.readonly();
      const name = languageNames[this.language()];
      view = new EditorView({
        parent: host,
        doc: this.value(),
        extensions: [
          basicSetup,
          languages[this.language()](),
          themeSlot.of(codeThemes[theme.current()].extension),
          EditorState.readOnly.of(readonly),
          EditorView.editable.of(!readonly),
          // Escape and then Tab moves on to the next control.
          readonly ? [] : keymap.of([indentWithTab]),
          // A line cannot be active when there is no cursor.
          readonly
            ? EditorView.theme({
                '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'transparent !important' },
              })
            : [],
          EditorView.contentAttributes.of({
            'aria-label': readonly
              ? `${name} code`
              : `${name} code. Press Escape, then Tab, to leave the editor.`,
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) this.value.set(update.state.doc.toString());
          }),
        ],
      });
      // Line heights change when the web font arrives.
      void document.fonts?.ready.then(() => view?.requestMeasure());
    });

    effect(() => {
      const { extension } = codeThemes[theme.current()];
      view?.dispatch({ effects: themeSlot.reconfigure(extension) });
    });

    effect(() => {
      const value = this.value();
      untracked(() => {
        if (view && view.state.doc.toString() !== value) {
          view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } });
        }
      });
    });

    inject(DestroyRef).onDestroy(() => view?.destroy());
  }
}
