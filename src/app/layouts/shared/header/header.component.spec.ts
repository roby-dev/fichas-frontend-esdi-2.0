import { AuthService } from '@/core/services/auth.service';
import { SessionService } from '@/core/services/session.service';
import { CommitteeMembership } from '@/features/committees/interfaces/committee-membership.interface';
import { CommitteeSwitchService } from '@/features/committees/services/committee-switch.service';
import { CommitteesService } from '@/features/committees/services/committees.service';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { UserState } from '@/features/users/states/user.state';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HeaderComponent } from './header.component';

describe('HeaderComponent committee switcher', () => {
  const north = { id: 'm-1', committee: { id: 'c-1', name: 'Comité Norte', committeeId: 'CG-1' } } as unknown as CommitteeMembership;
  const south = { id: 'm-2', committee: { id: 'c-2', name: 'Comité Sur', committeeId: 'CG-2' } } as unknown as CommitteeMembership;

  let switchTo: jasmine.Spy;

  function createHeader(options: { admin: boolean; memberships: CommitteeMembership[] }): ComponentFixture<HeaderComponent> {
    TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isAdmin: () => options.admin } },
        { provide: SessionService, useValue: { clear: () => undefined } },
        { provide: UserState, useValue: { user: signal(null) } },
        { provide: CommitteesService, useValue: {} },
        { provide: CommitteeSwitchService, useValue: { switchTo } },
      ],
    });
    const state = TestBed.inject(CommitteeState);
    state.userCommittees.set(options.memberships);
    state.committee.set(north.committee);

    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.componentRef.setInput('headerItems', []);
    fixture.componentRef.setInput('committeeName', 'Comité Norte');
    fixture.detectChanges();
    return fixture;
  }

  function switcherButton(fixture: ComponentFixture<HeaderComponent>): HTMLButtonElement | null {
    return fixture.nativeElement.querySelector('button[aria-label="Cambiar comité"]');
  }

  function options(fixture: ComponentFixture<HeaderComponent>): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('[role="menu"] button'));
  }

  beforeEach(() => {
    localStorage.clear();
    switchTo = jasmine.createSpy('switchTo');
  });

  afterEach(() => TestBed.resetTestingModule());

  it('shows a switcher button with the active committee name when the user has 2 or more committees', () => {
    const fixture = createHeader({ admin: false, memberships: [north, south] });

    const button = switcherButton(fixture);

    expect(button).not.toBeNull();
    expect(button!.textContent).toContain('Comité Norte');
  });

  it('lists every committee with the active one marked when the switcher is opened', () => {
    const fixture = createHeader({ admin: false, memberships: [north, south] });

    switcherButton(fixture)!.click();
    fixture.detectChanges();

    const items = options(fixture);
    expect(items.map((item) => item.textContent?.trim())).toEqual(['Comité Norte', 'Comité Sur']);
    expect(items[0].getAttribute('aria-current')).toBe('true');
    expect(items[1].hasAttribute('aria-current')).toBeFalse();
  });

  it('switches through the shared method and closes the list when a committee is chosen', () => {
    const fixture = createHeader({ admin: false, memberships: [north, south] });
    switcherButton(fixture)!.click();
    fixture.detectChanges();

    options(fixture)[1].click();
    fixture.detectChanges();

    expect(switchTo).toHaveBeenCalledOnceWith(south.committee);
    expect(options(fixture).length).toBe(0);
  });

  it('keeps the committee as plain text when the user has exactly one committee', () => {
    const fixture = createHeader({ admin: false, memberships: [north] });

    expect(switcherButton(fixture)).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Comité: Comité Norte');
  });

  it('does not render a notifications bell or a fake unread count', () => {
    const fixture = createHeader({ admin: false, memberships: [north, south] });

    expect(fixture.nativeElement.querySelector('[aria-label="Notifications"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('.bg-red-500')).toBeNull();
  });

  it('shows no committee information to an admin', () => {
    const fixture = createHeader({ admin: true, memberships: [north, south] });

    expect(switcherButton(fixture)).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Comité');
  });
});
