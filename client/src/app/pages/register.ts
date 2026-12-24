import { Component, inject, signal } from '@angular/core';
import {
  email,
  form,
  FormField,
  FormRoot,
  minLength,
  required,
  validate,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../core/auth';
import { errorMessage } from '../core/library';
import { FieldError } from '../shared/field-error';
import { Penguin } from '../shared/penguin';

@Component({
  selector: 'app-register',
  imports: [FieldError, FormField, FormRoot, Penguin, RouterLink],
  template: `
    <div class="sign">
      <app-penguin />
      <form [formRoot]="registration">
        <h1>Create an account</h1>
        @if (registration().errors()[0]; as error) {
          <p class="alert" role="alert">{{ error.message }}</p>
        }
        <div class="pair">
          <label class="field">
            <span>First name</span>
            <input autocomplete="given-name" [formField]="registration.firstName" />
            <app-field-error [field]="registration.firstName" />
          </label>
          <label class="field">
            <span>Last name</span>
            <input autocomplete="family-name" [formField]="registration.lastName" />
            <app-field-error [field]="registration.lastName" />
          </label>
        </div>
        <label class="field">
          <span>Email</span>
          <input type="email" autocomplete="email" [formField]="registration.email" />
          <app-field-error [field]="registration.email" />
        </label>
        <label class="field">
          <span>Password <small>at least 10 characters</small></span>
          <input type="password" autocomplete="new-password" [formField]="registration.password" />
          <app-field-error [field]="registration.password" />
        </label>
        <label class="field">
          <span>Repeat the password</span>
          <input type="password" autocomplete="new-password" [formField]="registration.repeated" />
          <app-field-error [field]="registration.repeated" />
        </label>
        <div class="pair">
          <label class="field">
            <span>Birth date <small>optional</small></span>
            <input type="date" autocomplete="bday" [formField]="registration.birthDate" />
          </label>
          <label class="field">
            <span>Gender <small>optional</small></span>
            <select [formField]="registration.gender">
              <option value="">Not set</option>
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </label>
        </div>
        <button class="button" type="submit" [disabled]="registration().submitting()">
          Create account
        </button>
        <p class="switch">Already have an account? <a routerLink="/login">Log in</a></p>
      </form>
    </div>
  `,
})
export class Register {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  protected readonly registration = form(
    signal({
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      repeated: '',
      birthDate: '',
      gender: '',
    }),
    (path) => {
      required(path.firstName, { message: 'Enter your first name.' });
      required(path.lastName, { message: 'Enter your last name.' });
      required(path.email, { message: 'Enter your email.' });
      email(path.email, { message: 'Enter a valid email address.' });
      required(path.password, { message: 'Choose a password.' });
      minLength(path.password, 10, { message: 'Use at least 10 characters.' });
      validate(path.repeated, ({ value, valueOf }) =>
        value() === valueOf(path.password)
          ? null
          : { kind: 'mismatch', message: 'The passwords do not match.' },
      );
    },
    {
      submission: {
        action: async (field) => {
          const { repeated: _, birthDate, gender, ...details } = field().value();
          try {
            await this.auth.register({
              ...details,
              birthDate: birthDate || null,
              gender: gender || null,
            });
          } catch (error) {
            return { kind: 'server', message: errorMessage(error) };
          }
          await this.router.navigateByUrl('/books');
          return;
        },
      },
    },
  );
}
