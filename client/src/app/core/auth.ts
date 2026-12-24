import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  birthDate: string | null;
  gender: string | null;
  createdAt: string;
}

export interface Registration {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  birthDate: string | null;
  gender: string | null;
}

/** Knows who is signed in. The session itself lives in a cookie scripts cannot read. */
@Service()
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly current = signal<User | null>(null);

  readonly user = this.current.asReadonly();
  readonly isSignedIn = computed(() => this.current() !== null);

  async restore() {
    try {
      const { user } = await firstValueFrom(
        this.http.get<{ user: User | null }>('/api/auth/session'),
      );
      this.current.set(user);
    } catch {
      // The API is unreachable. Start signed out; the next request reports the problem.
      this.current.set(null);
    }
  }

  login(email: string, password: string) {
    return this.signIn('/api/auth/login', { email, password });
  }

  register(details: Registration) {
    return this.signIn('/api/auth/register', details);
  }

  async rename(firstName: string, lastName: string) {
    const { user } = await firstValueFrom(
      this.http.put<{ user: User }>('/api/user', { firstName, lastName }),
    );
    this.current.set(user);
  }

  async logout() {
    await firstValueFrom(this.http.post('/api/auth/logout', {}));
    this.forget();
  }

  async deleteAccount(password: string) {
    await firstValueFrom(this.http.delete('/api/user', { body: { password } }));
    this.forget();
  }

  forget() {
    this.current.set(null);
  }

  private async signIn(url: string, body: object) {
    const { user } = await firstValueFrom(this.http.post<{ user: User }>(url, body));
    this.current.set(user);
  }
}
