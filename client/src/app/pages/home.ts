import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../core/auth';
import { Penguin } from '../shared/penguin';
import { SampleNote } from './sample-note';

@Component({
  selector: 'app-home',
  imports: [Penguin, RouterLink, SampleNote],
  template: `
    <section class="hero">
      <div class="pitch">
        <h1>Take notes now!</h1>
        <p>
          Keep what you learned and the code that proves it on the same page, in notebooks only you
          can open.
        </p>
        @if (auth.isSignedIn()) {
          <a class="button" routerLink="/books">Open your notebooks</a>
        } @else {
          <a class="button" routerLink="/register">Create an account</a>
          <a class="button quiet" routerLink="/login">Log in</a>
        }
      </div>
      <app-penguin />
    </section>
    <section class="sample" aria-label="Sample note">
      @defer (on immediate) {
        <app-sample-note />
      } @placeholder {
        <div class="placeholder"></div>
      }
    </section>
  `,
  styles: `
    .hero {
      background: var(--teal);
    }
    .hero,
    .sample {
      padding-inline: max(var(--gutter), (100vw - 64rem) / 2);
    }
    .hero {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 2rem;
      padding-top: 3.5rem;
    }
    .pitch {
      max-width: 34rem;
      padding-bottom: 3.5rem;
    }
    h1 {
      font-size: clamp(3rem, 1.6rem + 6vw, 6rem);
      font-weight: 800;
      line-height: 0.95;
      letter-spacing: -0.02em;
    }
    p {
      max-width: 28rem;
      margin: 1.25rem 0 1.75rem;
      font-size: 1.1875rem;
    }
    .button {
      margin: 0 0.5rem 0.5rem 0;
    }
    .button.quiet:hover {
      border-color: var(--ink);
      background: var(--ink);
      color: #fff;
    }
    app-penguin {
      flex: 0 1 20rem;
      min-width: 9rem;
      margin-right: 3%;
    }
    .sample {
      padding-bottom: 5rem;
      background: linear-gradient(var(--teal) 7rem, transparent 7rem);
    }
    .placeholder {
      min-height: 32rem;
      background: var(--paper);
    }
    @media (max-width: 40rem) {
      .hero {
        display: block;
        padding-top: 2.5rem;
      }
      .pitch {
        padding-bottom: 1.5rem;
      }
      app-penguin {
        width: 10rem;
        margin: 0 1.5rem 0 auto;
      }
    }
  `,
})
export class Home {
  protected readonly auth = inject(Auth);
}
