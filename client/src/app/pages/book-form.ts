import { Component, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { type BookData, type BookDetails, errorMessage, Library } from '../core/library';
import { FieldError } from '../shared/field-error';

const empty: BookDetails = { name: '', description: '', topic: '' };

/** A dialog that creates a notebook, or changes one when open() is given it. */
@Component({
  selector: 'app-book-form',
  imports: [FieldError, FormField, FormRoot],
  template: `
    <dialog #dialog aria-labelledby="book-form-title">
      <form [formRoot]="book">
        <h2 id="book-form-title">{{ editing() ? 'Edit notebook' : 'New notebook' }}</h2>
        @if (book().errors()[0]; as error) {
          <p class="alert" role="alert">{{ error.message }}</p>
        }
        <label class="field">
          <span>Name</span>
          <input [formField]="book.name" />
          <app-field-error [field]="book.name" />
        </label>
        <label class="field">
          <span>Description <small>optional</small></span>
          <textarea rows="3" [formField]="book.description"></textarea>
          <app-field-error [field]="book.description" />
        </label>
        <label class="field">
          <span>Topic <small>optional, notebooks on one topic share a color</small></span>
          <input [formField]="book.topic" />
          <app-field-error [field]="book.topic" />
        </label>
        <div class="actions">
          <button type="button" class="button quiet" (click)="close()">Cancel</button>
          <button type="submit" class="button" [disabled]="book().submitting()">
            {{ editing() ? 'Save notebook' : 'Create notebook' }}
          </button>
        </div>
      </form>
    </dialog>
  `,
})
export class BookForm {
  readonly saved = output<BookData>();

  private readonly library = inject(Library);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  protected readonly editing = signal<BookData | null>(null);
  private readonly model = signal(empty);

  protected readonly book = form(
    this.model,
    (path) => {
      required(path.name, { message: 'Give the notebook a name.' });
      maxLength(path.name, 80, { message: 'Use at most 80 characters.' });
      maxLength(path.description, 300, { message: 'Use at most 300 characters.' });
      maxLength(path.topic, 40, { message: 'Use at most 40 characters.' });
    },
    {
      submission: {
        action: async (field) => {
          const editing = this.editing();
          const details = field().value();
          try {
            const saved = editing
              ? await this.library.updateBook(editing.id, details)
              : await this.library.createBook(details);
            this.close();
            this.saved.emit(saved);
            return;
          } catch (error) {
            return { kind: 'server', message: errorMessage(error) };
          }
        },
      },
    },
  );

  open(book: BookData | null = null) {
    this.editing.set(book);
    this.book().reset(
      book ? { name: book.name, description: book.description, topic: book.topic } : empty,
    );
    this.dialog().nativeElement.showModal();
  }

  protected close() {
    this.dialog().nativeElement.close();
  }
}
