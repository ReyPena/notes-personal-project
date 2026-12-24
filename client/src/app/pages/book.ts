import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, effect, inject, input, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { type BookData, errorMessage, Library, type NoteSummary } from '../core/library';
import { Confirm } from '../shared/confirm';
import { BookForm } from './book-form';

@Component({
  selector: 'app-book',
  imports: [BookForm, DatePipe, RouterLink],
  templateUrl: './book.html',
  styleUrl: './book.css',
})
export class Book {
  readonly id = input.required<string>();

  private readonly library = inject(Library);
  private readonly confirm = inject(Confirm);

  protected readonly book = httpResource<BookData>(() => `/api/books/${this.id()}`);
  protected readonly notes = httpResource<NoteSummary[]>(() => `/api/books/${this.id()}/notes`);
  protected readonly problem = signal('');
  protected readonly errorMessage = errorMessage;

  constructor() {
    const title = inject(Title);
    effect(() => {
      if (this.book.hasValue()) title.setTitle(`${this.book.value().name} | Note Me`);
    });
  }

  protected async delete(note: NoteSummary) {
    const confirmed = await this.confirm.ask({
      title: `Delete ${note.name}?`,
      message: 'This cannot be undone.',
      action: 'Delete note',
    });
    if (!confirmed) return;
    this.problem.set('');
    try {
      await this.library.deleteNote(note.id);
    } catch (error) {
      this.problem.set(errorMessage(error));
    }
    this.notes.reload();
  }
}
