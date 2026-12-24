import { inject } from '@angular/core';
import { type CanActivateFn, type CanDeactivateFn, Router } from '@angular/router';
import { Confirm } from '../shared/confirm';
import { Auth } from './auth';

export const signedIn: CanActivateFn = (_route, state) =>
  inject(Auth).isSignedIn() ||
  inject(Router).createUrlTree(['/login'], { queryParams: { next: state.url } });

export const signedOut: CanActivateFn = () =>
  !inject(Auth).isSignedIn() || inject(Router).createUrlTree(['/books']);

export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

export const keepUnsavedChanges: CanDeactivateFn<HasUnsavedChanges> = (page) => {
  // Without a session the changes cannot be saved, and staying would be a dead end.
  if (!page.hasUnsavedChanges() || !inject(Auth).isSignedIn()) return true;
  return inject(Confirm).ask({
    title: 'Leave without saving?',
    message: 'Your changes to this note will be lost.',
    action: 'Leave',
  });
};
