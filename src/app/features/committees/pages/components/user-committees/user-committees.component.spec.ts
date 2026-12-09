import { ChildrenState } from '@/features/children/states/children.state';
import { CommitteeMembership } from '@/features/committees/interfaces/committee-membership.interface';
import { CommitteesService } from '@/features/committees/services/committees.service';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { CommunityHallState } from '@/features/community-halls/states/community-hall.state';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { UserCommitteesComponent } from './user-committees.component';

describe('UserCommitteesComponent', () => {
  const north = { id: 'm-1', committee: { id: 'c-1', name: 'Comité Norte', committeeId: 'CG-1' } } as unknown as CommitteeMembership;
  const south = { id: 'm-2', committee: { id: 'c-2', name: 'Comité Sur', committeeId: 'CG-2' } } as unknown as CommitteeMembership;

  const loadCommunityHalls = jasmine.createSpy('loadCommunityHalls').and.returnValue(of([]));
  const loadChildren = jasmine.createSpy('loadChildren').and.returnValue(of([]));
  const navigate = jasmine.createSpy('navigate');

  function createComponent() {
    TestBed.configureTestingModule({
      imports: [UserCommitteesComponent],
      providers: [
        { provide: CommitteesService, useValue: {} },
        { provide: CommunityHallState, useValue: { loadCommunityHalls } },
        { provide: ChildrenState, useValue: { loadChildren } },
        { provide: Router, useValue: { navigate } },
      ],
    });
    const state = TestBed.inject(CommitteeState);
    state.userCommittees.set([north, south]);
    state.committee.set(north.committee);
    const fixture = TestBed.createComponent(UserCommitteesComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => {
    localStorage.clear();
    loadCommunityHalls.calls.reset();
    loadChildren.calls.reset();
    navigate.calls.reset();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('renders each membership as a keyboard reachable button', () => {
    const fixture = createComponent();

    const buttons = fixture.nativeElement.querySelectorAll('li button[type="button"]') as NodeListOf<HTMLButtonElement>;

    expect(buttons.length).toBe(2);
    expect(buttons[0].textContent).toContain('Comité Norte');
    expect(buttons[1].textContent).toContain('Comité Sur');
  });

  it('marks only the active committee with aria-current', () => {
    const fixture = createComponent();

    const buttons = fixture.nativeElement.querySelectorAll('li button') as NodeListOf<HTMLButtonElement>;

    expect(buttons[0].getAttribute('aria-current')).toBe('true');
    expect(buttons[1].hasAttribute('aria-current')).toBeFalse();
  });

  it('switches committee, reloads halls and children and lands on the dashboard when a button is clicked', () => {
    const fixture = createComponent();
    const buttons = fixture.nativeElement.querySelectorAll('li button') as NodeListOf<HTMLButtonElement>;

    buttons[1].click();

    expect(TestBed.inject(CommitteeState).committee()?.id).toBe('c-2');
    expect(loadCommunityHalls).toHaveBeenCalledTimes(1);
    expect(loadChildren).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(['/user/dashboard']);
  });

  it('shows the empty message when the user has no committees', () => {
    const fixture = createComponent();
    TestBed.inject(CommitteeState).userCommittees.set([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No hay comités disponibles.');
  });
});
