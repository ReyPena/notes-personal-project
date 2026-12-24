import { httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { HasUnsavedChanges } from '../core/guards';
import {
  type Block,
  type BlockLanguage,
  errorMessage,
  languageNames,
  Library,
  type NoteData,
  type NoteDetails,
  parseTags,
} from '../core/library';
import { CodeEditor } from '../editors/code-editor';
import { RichText } from '../editors/rich-text';
import { ThemePicker } from '../editors/theme-picker';
import { Confirm } from '../shared/confirm';

/** A block and a key that stays the same while blocks around it are removed. */
type DraftBlock = Block & { key: number };

const blankNote: NoteDetails = { name: '', tags: [], content: [] };

/** Writes a new note when given a bookId, and edits an existing one when given an id. */
@Component({
  selector: 'app-note-editor',
  imports: [CodeEditor, RichText, RouterLink, ThemePicker],
  templateUrl: './note-editor.html',
  styleUrl: './note-editor.css',
  host: { '(window:beforeunload)': 'warnBeforeUnload($event)' },
})
export class NoteEditor implements HasUnsavedChanges {
  readonly id = input<string>();
  readonly bookId = input<string>();

  private readonly library = inject(Library);
  private readonly router = inject(Router);
  private readonly confirm = inject(Confirm);

  protected readonly existing = httpResource<NoteData>(() =>
    this.id() ? `/api/notes/${this.id()}` : undefined,
  );
  protected readonly ready = computed(() => !this.id() || this.existing.hasValue());
  protected readonly cancelLink = computed(() =>
    this.id() ? ['/notes', this.id()] : ['/books', this.bookId()],
  );

  protected readonly name = signal('');
  protected readonly tags = signal('');
  protected readonly blocks = signal<DraftBlock[]>([]);
  protected readonly saving = signal(false);
  protected readonly problem = signal('');

  protected readonly names = languageNames;
  protected readonly languages: BlockLanguage[] = ['text', 'html', 'css', 'javascript'];
  protected readonly errorMessage = errorMessage;

  private nextKey = 0;
  private savedAs = JSON.stringify(blankNote);
  private readonly draft = computed<NoteDetails>(() => ({
    name: this.name().trim(),
    tags: parseTags(this.tags()),
    content: this.blocks().map(({ language, text }) => ({ language, text })),
  }));

  constructor() {
    effect(() => {
      if (!this.existing.hasValue()) return;
      const note = this.existing.value();
      untracked(() => {
        this.name.set(note.name);
        this.tags.set(note.tags.join(', '));
        this.blocks.set(note.content.map((block) => ({ ...block, key: this.nextKey++ })));
        this.markSaved();
      });
    });
  }

  hasUnsavedChanges() {
    return JSON.stringify(this.draft()) !== this.savedAs;
  }

  protected warnBeforeUnload(event: BeforeUnloadEvent) {
    if (this.hasUnsavedChanges()) event.preventDefault();
  }

  protected addBlock(language: BlockLanguage) {
    this.blocks.update((blocks) => [...blocks, { language, text: '', key: this.nextKey++ }]);
  }

  protected setText(key: number, text: string) {
    this.blocks.update((blocks) =>
      blocks.map((block) => (block.key === key ? { ...block, text } : block)),
    );
  }

  protected async removeBlock({ key, language, text }: DraftBlock) {
    const kind = language === 'text' ? 'text' : `${languageNames[language]} snippet`;
    const confirmed =
      isBlank(text) ||
      (await this.confirm.ask({
        title: `Remove this ${kind}?`,
        message: 'It is gone for good once you save the note.',
        action: 'Remove',
      }));
    if (confirmed) this.blocks.update((blocks) => blocks.filter((block) => block.key !== key));
  }

  protected async save() {
    const note = this.draft();
    if (!note.name) {
      this.problem.set('Give the note a name before saving it.');
      return;
    }
    this.problem.set('');
    this.saving.set(true);
    try {
      const id = this.id();
      const saved = id
        ? await this.library.updateNote(id, note)
        : await this.library.createNote(this.bookId()!, note);
      this.markSaved();
      await this.router.navigate(['/notes', saved.id]);
    } catch (error) {
      this.problem.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  protected async delete(note: NoteData) {
    const confirmed = await this.confirm.ask({
      title: `Delete ${note.name}?`,
      message: 'This cannot be undone.',
      action: 'Delete note',
    });
    if (!confirmed) return;
    try {
      await this.library.deleteNote(note.id);
      this.markSaved();
      await this.router.navigate(['/books', note.bookId]);
    } catch (error) {
      this.problem.set(errorMessage(error));
    }
  }

  private markSaved() {
    this.savedAs = JSON.stringify(this.draft());
  }
}

/** The text editor reports an empty paragraph when nothing has been typed. */
function isBlank(text: string) {
  return text.trim() === '' || text === '<p></p>';
}
