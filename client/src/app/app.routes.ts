import type { Routes } from '@angular/router';
import { keepUnsavedChanges, signedIn, signedOut } from './core/guards';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Note Me',
    loadComponent: () => import('./pages/home').then((m) => m.Home),
  },
  {
    path: 'login',
    title: 'Log in | Note Me',
    canActivate: [signedOut],
    loadComponent: () => import('./pages/login').then((m) => m.Login),
  },
  {
    path: 'register',
    title: 'Create an account | Note Me',
    canActivate: [signedOut],
    loadComponent: () => import('./pages/register').then((m) => m.Register),
  },
  {
    path: '',
    canActivateChild: [signedIn],
    children: [
      {
        path: 'profile',
        title: 'Profile | Note Me',
        loadComponent: () => import('./pages/profile').then((m) => m.Profile),
      },
      {
        path: 'books',
        title: 'Notebooks | Note Me',
        loadComponent: () => import('./pages/books').then((m) => m.Books),
      },
      {
        path: 'books/:id',
        title: 'Notebook | Note Me',
        loadComponent: () => import('./pages/book').then((m) => m.Book),
      },
      {
        path: 'books/:bookId/new-note',
        title: 'New note | Note Me',
        canDeactivate: [keepUnsavedChanges],
        loadComponent: () => import('./pages/note-editor').then((m) => m.NoteEditor),
      },
      {
        path: 'notes/:id',
        title: 'Note | Note Me',
        loadComponent: () => import('./pages/note').then((m) => m.Note),
      },
      {
        path: 'notes/:id/edit',
        title: 'Edit note | Note Me',
        canDeactivate: [keepUnsavedChanges],
        loadComponent: () => import('./pages/note-editor').then((m) => m.NoteEditor),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
