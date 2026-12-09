import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '../constants/constants';
import { fakeToken } from '../testing/fake-token';
import { SessionService } from '../services/session.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  const expired = () => fakeToken({ exp: Math.floor(Date.now() / 1000) - 60 });
  let router: jasmine.SpyObj<Router>;
  let session: jasmine.SpyObj<SessionService>;

  const run = (url = '/user') =>
    TestBed.runInInjectionContext(() => authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot));

  beforeEach(() => {
    localStorage.clear();
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    session = jasmine.createSpyObj<SessionService>('SessionService', ['clear']);
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: router },
        { provide: SessionService, useValue: session },
      ],
    });
  });

  afterEach(() => localStorage.clear());

  it('sends an anonymous visitor to login', () => {
    expect(run()).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('allows a valid session', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken());

    expect(run()).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('allows an expired access token while a refresh token can still renew it', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, expired());
    localStorage.setItem(REFRESH_TOKEN_KEY, 'refresh');

    expect(run()).toBeTrue();
    expect(session.clear).not.toHaveBeenCalled();
  });

  it('clears the session and sends the user to login when the token is expired and cannot be renewed', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, expired());

    expect(run()).toBeFalse();
    expect(session.clear).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('forces the change-password page when the password must change', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken({ mustChangePassword: true }));

    expect(run('/user')).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/change-password']);
  });

  it('lets the change-password page load when the password must change', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken({ mustChangePassword: true }));

    expect(run('/auth/change-password')).toBeTrue();
  });
});
