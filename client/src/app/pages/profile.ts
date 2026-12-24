import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { Auth } from '../core/auth';
import { errorMessage } from '../core/library';
import { FieldError } from '../shared/field-error';

@Component({
  selector: 'app-profile',
  imports: [DatePipe, FieldError, FormField, FormRoot],
  template: `
    <div class="page">
      @if (auth.user(); as user) {
        <h1>Hello, {{ user.firstName }}</h1>
        <dl>
          <dt>Email</dt>
          <dd>{{ user.email }}</dd>
          @if (user.birthDate) {
            <dt>Birth date</dt>
            <dd>{{ user.birthDate | date: 'longDate' }}</dd>
          }
          @if (user.gender) {
            <dt>Gender</dt>
            <dd>{{ user.gender }}</dd>
          }
          <dt>Joined</dt>
          <dd>{{ user.createdAt | date: 'longDate' }}</dd>
        </dl>
      }

      <form [formRoot]="names">
        <h2>Change your name</h2>
        @if (names().errors()[0]; as error) {
          <p class="alert" role="alert">{{ error.message }}</p>
        }
        <div class="pair">
          <label class="field">
            <span>First name</span>
            <input autocomplete="given-name" [formField]="names.firstName" />
            <app-field-error [field]="names.firstName" />
          </label>
          <label class="field">
            <span>Last name</span>
            <input autocomplete="family-name" [formField]="names.lastName" />
            <app-field-error [field]="names.lastName" />
          </label>
        </div>
        <button class="button" type="submit" [disabled]="names().submitting()">Save name</button>
        <span class="saved" role="status">{{ saved() ? 'Name saved.' : '' }}</span>
      </form>

      <form [formRoot]="removal">
        <h2>Delete your account</h2>
        <p>This also deletes all your notebooks and notes. It cannot be undone.</p>
        @if (removal().errors()[0]; as error) {
          <p class="alert" role="alert">{{ error.message }}</p>
        }
        <label class="field">
          <span>Your password</span>
          <input
            type="password"
            autocomplete="current-password"
            [formField]="removal.password"
          />
          <app-field-error [field]="removal.password" />
        </label>
        <button class="button danger" type="submit" [disabled]="removal().submitting()">
          Delete account
        </button>
      </form>
    </div>
  `,
  styles: `
    .page {
      max-width: 44rem;
    }
    dl {
      display: grid;
      grid-template-columns: max-content minmax(0, 1fr);
      gap: 0.375rem 1.5rem;
      margin: 1.5rem 0 2.5rem;
    }
    dt {
      font-weight: 600;
    }
    dd {
      margin: 0;
      overflow-wrap: anywhere;
    }
    form {
      padding: 1.75rem 0;
      border-top: 2px solid var(--ink);
    }
    h2 {
      margin-bottom: 1rem;
    }
    .saved {
      margin-left: 1rem;
    }
  `,
})
export class Profile {
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly saved = signal(false);

  protected readonly names = form(
    signal({
      firstName: this.auth.user()?.firstName ?? '',
      lastName: this.auth.user()?.lastName ?? '',
    }),
    (path) => {
      required(path.firstName, { message: 'Enter your first name.' });
      required(path.lastName, { message: 'Enter your last name.' });
    },
    {
      submission: {
        action: async (field) => {
          const { firstName, lastName } = field().value();
          this.saved.set(false);
          try {
            await this.auth.rename(firstName, lastName);
            this.saved.set(true);
            return;
          } catch (error) {
            return { kind: 'server', message: errorMessage(error) };
          }
        },
      },
    },
  );

  protected readonly removal = form(
    signal({ password: '' }),
    (path) => required(path.password, { message: 'Enter your password to confirm.' }),
    {
      submission: {
        action: async (field) => {
          try {
            await this.auth.deleteAccount(field().value().password);
          } catch (error) {
            return { kind: 'server', message: errorMessage(error) };
          }
          await this.router.navigateByUrl('/');
          return;
        },
      },
    },
  );
}
