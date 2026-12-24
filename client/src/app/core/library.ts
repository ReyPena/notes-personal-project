import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export type CodeLanguage = 'html' | 'css' | 'javascript';
export type BlockLanguage = 'text' | CodeLanguage;

export interface Block {
  language: BlockLanguage;
  /** Sanitized HTML for text blocks, source code for the others. */
  text: string;
}

export interface BookDetails {
  name: string;
  description: string;
  topic: string;
}

export interface BookData extends BookDetails {
  id: string;
  noteCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface NoteSummary {
  id: string;
  bookId: string;
  name: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface NoteDetails {
  name: string;
  tags: string[];
  content: Block[];
}

export type NoteData = NoteSummary & NoteDetails;

export const languageNames: Record<BlockLanguage, string> = {
  text: 'Text',
  html: 'HTML',
  css: 'CSS',
  javascript: 'JavaScript',
};

/** Changes to books and notes. Pages read them with httpResource. */
@Service()
export class Library {
  private readonly http = inject(HttpClient);

  createBook(book: BookDetails) {
    return firstValueFrom(this.http.post<BookData>('/api/books', book));
  }

  updateBook(id: string, book: BookDetails) {
    return firstValueFrom(this.http.put<BookData>(`/api/books/${id}`, book));
  }

  deleteBook(id: string) {
    return firstValueFrom(this.http.delete(`/api/books/${id}`));
  }

  createNote(bookId: string, note: NoteDetails) {
    return firstValueFrom(this.http.post<NoteData>(`/api/books/${bookId}/notes`, note));
  }

  updateNote(id: string, note: NoteDetails) {
    return firstValueFrom(this.http.put<NoteData>(`/api/notes/${id}`, note));
  }

  deleteNote(id: string) {
    return firstValueFrom(this.http.delete(`/api/notes/${id}`));
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0 || error.status >= 502) {
      return 'The server cannot be reached. Check your connection and try again.';
    }
    if (typeof error.error?.message === 'string') return error.error.message;
  }
  return 'Something went wrong. Try again.';
}

/** Turns "css, layout, css" into ["css", "layout"]. */
export function parseTags(input: string): string[] {
  const tags = input.split(',').map((tag) => tag.trim());
  return [...new Set(tags.filter(Boolean))];
}
