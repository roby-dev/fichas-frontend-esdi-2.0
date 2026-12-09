import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { ACCESS_TOKEN_KEY, COMMITTEE_ID_KEY, COMMITTEE_NAME_KEY } from '../constants/constants';
import { fakeToken } from '../testing/fake-token';
import { committeeGuard } from './committee.guard';

describe('committeeGuard', () => {
  let router: jasmine.SpyObj<Router>;

  const run = () =>
    TestBed.runInInjectionContext(() => committeeGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));

  beforeEach(() => {
    localStorage.clear();
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({ providers: [{ provide: Router, useValue: router }] });
  });

  afterEach(() => localStorage.clear());

  it('allows access when a committee is selected', () => {
    localStorage.setItem(COMMITTEE_ID_KEY, 'committee-1');
    localStorage.setItem(COMMITTEE_NAME_KEY, 'Comité 1');

    expect(run()).toBeTrue();
  });

  it('sends a regular user to the user committee picker when none is selected', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken({ roles: ['user'] }));

    expect(run()).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/user/committee']);
  });

  it('sends an admin to the admin committee picker when none is selected', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, fakeToken({ roles: ['admin'] }));

    expect(run()).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/admin/committee']);
  });
});
