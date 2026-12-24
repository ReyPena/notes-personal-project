import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, effect, inject, input } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { errorMessage, type NoteData } from '../core/library';
import { ThemePicker } from '../editors/theme-picker';
import { NoteContent } from './note-content';

@Component({
  selector: 'app-note',
  imports: [DatePipe, NoteContent, RouterLink, ThemePicker],
  template: `
    <div class="page">
      @if (note.error(); as error) {
        <p class="alert" role="alert">{{ errorMessage(error) }}</p>
        <a routerLink="/books">All notebooks</a>
      } @else if (note.hasValue()) {
        <div class="bar">
          <a [routerLink]="['/books', note.value().bookId]">Back to the notebook</a>
          @if (hasCode()) {
            <app-theme-picker />
          }
          <a class="button" [routerLink]="['/notes', id(), 'edit']">Edit note</a>
        </div>
        <article class="sheet">
          <header class="sheet-row">
            <span></span>
            <div>
              <h1>{{ note.value().name }}</h1>
              <p>
                Last changed
                <time [attr.datetime]="note.value().updatedAt">
                  {{ note.value().updatedAt | date: 'longDate' }}
                </time>
              </p>
              @if (note.value().tags.length) {
                <ul class="tags" aria-label="Tags">
                  @for (tag of note.value().tags; track tag) {
                    <li>{{ tag }}</li>
                  }
                </ul>
              }
            </div>
          </header>
          <app-note-content [blocks]="note.value().content" />
        </article>
      } @else {
        <p role="status">Loading the note</p>
      }
    </div>
  `,
  styles: `
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem 2rem;
      margin-bottom: 1.25rem;
    }
    header {
      margin-bottom: 1.75rem;
    }
    header p {
      margin: 0.375rem 0 0.75rem;
      color: var(--soft-ink);
    }
  `,
})
export class Note {
  readonly id = input.required<string>();

  protected readonly note = httpResource<NoteData>(() => `/api/notes/${this.id()}`);
  protected readonly errorMessage = errorMessage;

  constructor() {
    const title = inject(Title);
    effect(() => {
      if (this.note.hasValue()) title.setTitle(`${this.note.value().name} | Note Me`);
    });
  }

  protected hasCode() {
    return this.note.hasValue() && this.note.value().content.some((b) => b.language !== 'text');
  }
}
