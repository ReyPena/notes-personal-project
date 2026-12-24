import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Auth } from './auth';
import { signedIn, signedOut } from './guards';
import { sessionInterceptor } from './session-interceptor';

@Component({ template: '' })
class Page {}

describe('session', () => {
  let http: HttpTestingController;
  let auth: Auth;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([sessionInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'login', component: Page, canActivate: [signedOut] },
          { path: 'books', component: Page, canActivate: [signedIn] },
        ]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(Auth);
    router = TestBed.inject(Router);
  });

  afterEach(() => http.verify());

  async function restore(user: object | null) {
    const restored = auth.restore();
    http.expectOne('/api/auth/session').flush({ user });
    await restored;
  }

  it('sends visitors to the login page and remembers where they were going', async () => {
    await restore(null);
    await RouterTestingHarness.create('/books');
    expect(router.url).toBe('/login?next=%2Fbooks');
  });

  it('lets a signed-in person through, and skips the login page', async () => {
    await restore({ id: '1' });
    await RouterTestingHarness.create('/login');
    expect(router.url).toBe('/books');
  });

  it('signs out when the API says that the session has ended', async () => {
    await restore({ id: '1' });
    await RouterTestingHarness.create('/books');
    TestBed.inject(HttpClient).get('/api/books').subscribe({ error: () => undefined });
    http.expectOne('/api/books').flush(null, { status: 401, statusText: 'Unauthorized' });
    await vi.waitFor(() => expect(router.url).toBe('/login?next=%2Fbooks'));
    expect(auth.isSignedIn()).toBe(false);
  });

  it('starts signed out when the API cannot be reached', async () => {
    const restored = auth.restore();
    http.expectOne('/api/auth/session').error(new ProgressEvent('error'));
    await restored;
    expect(auth.isSignedIn()).toBe(false);
  });
});
