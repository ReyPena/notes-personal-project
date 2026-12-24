import { httpResource } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type BookData, errorMessage, Library } from '../core/library';
import { Confirm } from '../shared/confirm';
import { BookForm } from './book-form';
import { coverFor } from './cover';

@Component({
  selector: 'app-books',
  imports: [BookForm, RouterLink],
  templateUrl: './books.html',
  styleUrl: './books.css',
})
export class Books {
  private readonly library = inject(Library);
  private readonly confirm = inject(Confirm);

  protected readonly books = httpResource<BookData[]>(() => '/api/books');
  protected readonly problem = signal('');
  protected readonly coverFor = coverFor;
  protected readonly errorMessage = errorMessage;

  protected async delete(book: BookData) {
    const confirmed = await this.confirm.ask({
      title: `Delete ${book.name}?`,
      message: deletionWarning(book.noteCount),
      action: 'Delete notebook',
    });
    if (!confirmed) return;
    this.problem.set('');
    try {
      await this.library.deleteBook(book.id);
    } catch (error) {
      this.problem.set(errorMessage(error));
    }
    this.books.reload();
  }
}

export function deletionWarning(noteCount: number) {
  if (noteCount === 0) return 'The notebook is empty. This cannot be undone.';
  const notes = noteCount === 1 ? 'its note' : `its ${noteCount} notes`;
  return `This also deletes ${notes}. It cannot be undone.`;
}
