import { Component, inject, input, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../core/auth';
import { errorMessage } from '../core/library';
import { FieldError } from '../shared/field-error';
import { Penguin } from '../shared/penguin';

@Component({
  selector: 'app-login',
  imports: [FieldError, FormField, FormRoot, Penguin, RouterLink],
  template: `
    <div class="sign">
      <app-penguin />
      <form [formRoot]="login">
        <h1>Log in</h1>
        @if (login().errors()[0]; as error) {
          <p class="alert" role="alert">{{ error.message }}</p>
        }
        <label class="field">
          <span>Email</span>
          <input type="email" autocomplete="email" [formField]="login.email" />
          <app-field-error [field]="login.email" />
        </label>
        <label class="field">
          <span>Password</span>
          <input type="password" autocomplete="current-password" [formField]="login.password" />
          <app-field-error [field]="login.password" />
        </label>
        <button class="button" type="submit" [disabled]="login().submitting()">Log in</button>
        <p class="switch">New here? <a routerLink="/register">Create an account</a></p>
      </form>
    </div>
  `,
})
export class Login {
  /** Where to go afterwards, from the address bar. */
  readonly next = input<string>();

  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  protected readonly login = form(
    signal({ email: '', password: '' }),
    (path) => {
      required(path.email, { message: 'Enter your email.' });
      required(path.password, { message: 'Enter your password.' });
    },
    {
      submission: {
        action: async (field) => {
          const { email, password } = field().value();
          try {
            await this.auth.login(email, password);
          } catch (error) {
            return { kind: 'server', message: errorMessage(error) };
          }
          await this.router.navigateByUrl(this.next() ?? '/books');
          return;
        },
      },
    },
  );
}
