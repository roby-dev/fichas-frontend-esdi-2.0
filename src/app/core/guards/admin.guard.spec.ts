import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { ACCESS_TOKEN_KEY } from '../constants/constants';
import { fakeToken } from '../testing/fake-token';
import { adminGuard } from './admin.guard';

describe('adminGuard', () => {
  let router: jasmine.SpyObj<Router>;

  const run = () =>
    TestBed.runInInjectionContext(() => adminGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));

  beforeEach(() => {
    localStorage.clear();
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({ providers: [{ provide: Router, useValue: router }] });
  });

  afterEach(() => localStorage.clear());

  it('allows an admin', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken({ roles: ['admin'] }));

    expect(run()).toBeTrue();
  });

  it('sends a non-admin to the user area', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken({ roles: ['user', 'AT'] }));

    expect(run()).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/user']);
  });
});
