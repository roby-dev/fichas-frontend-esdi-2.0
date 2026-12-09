import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { ACCESS_TOKEN_KEY } from '../constants/constants';
import { fakeToken } from '../testing/fake-token';
import { redirectGuard } from './redirect.guard';

describe('redirectGuard', () => {
  let router: Router;

  const target = () => {
    const result = TestBed.runInInjectionContext(() =>
      redirectGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    return router.serializeUrl(result as UrlTree);
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    router = TestBed.inject(Router);
  });

  afterEach(() => localStorage.clear());

  it('redirects an anonymous visitor to login', () => {
    expect(target()).toBe('/auth/login');
  });

  it('redirects a user who must change the password to the change-password page', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken({ mustChangePassword: true }));

    expect(target()).toBe('/auth/change-password');
  });

  it('redirects an admin to the admin area', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken({ roles: ['admin'] }));

    expect(target()).toBe('/admin');
  });

  it('redirects a regular user to the user area', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken({ roles: ['user'] }));

    expect(target()).toBe('/user');
  });
});
