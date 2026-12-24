import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from './core/auth';
import { ConfirmDialog } from './shared/confirm';

@Component({
  selector: 'app-root',
  imports: [ConfirmDialog, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <header>
      <a class="brand" routerLink="/">
        <img src="penguin.svg" alt="" width="36" height="36" />
        Note Me
      </a>
      <nav aria-label="Main">
        @if (auth.isSignedIn()) {
          <a routerLink="/books" routerLinkActive="current">Notebooks</a>
          <a routerLink="/profile" routerLinkActive="current">Profile</a>
          <button type="button" (click)="logout()">Log out</button>
        } @else {
          <a routerLink="/login" routerLinkActive="current">Log in</a>
          <a routerLink="/register" routerLinkActive="current">Register</a>
        }
      </nav>
    </header>
    <main>
      <router-outlet />
    </main>
    <app-confirm-dialog />
  `,
  styles: `
    header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.25rem 1.5rem;
      padding: 0.75rem var(--gutter);
      background: var(--ink);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 0.625rem;
      color: #fff;
      font: 700 1.375rem/1 var(--display);
      text-decoration: none;
    }
    nav {
      display: flex;
      gap: 0.25rem;
      margin-inline: -0.75rem;
    }
    nav a,
    nav button {
      padding: 0.5rem 0.75rem;
      border: 0;
      background: none;
      color: #fff;
      font: inherit;
      text-decoration: none;
      cursor: pointer;
    }
    nav a:hover,
    nav button:hover {
      text-decoration: underline;
      text-underline-offset: 0.35em;
    }
    nav .current {
      text-decoration: underline;
      text-decoration-color: var(--teal);
      text-decoration-thickness: 3px;
      text-underline-offset: 0.35em;
    }
    header :focus-visible {
      outline-color: var(--teal);
    }
  `,
})
export class App {
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);

  protected async logout() {
    // Leave first, so that a page with unsaved changes can object.
    if (this.router.url !== '/' && !(await this.router.navigateByUrl('/'))) return;
    await this.auth.logout();
  }
}
