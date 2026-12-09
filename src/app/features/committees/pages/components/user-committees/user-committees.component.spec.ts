import { CommitteeMembership } from '@/features/committees/interfaces/committee-membership.interface';
import { CommitteeSwitchService } from '@/features/committees/services/committee-switch.service';
import { CommitteesService } from '@/features/committees/services/committees.service';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { TestBed } from '@angular/core/testing';
import { UserCommitteesComponent } from './user-committees.component';

describe('UserCommitteesComponent', () => {
  const north = { id: 'm-1', committee: { id: 'c-1', name: 'Comité Norte', committeeId: 'CG-1' } } as unknown as CommitteeMembership;
  const south = { id: 'm-2', committee: { id: 'c-2', name: 'Comité Sur', committeeId: 'CG-2' } } as unknown as CommitteeMembership;

  const switchTo = jasmine.createSpy('switchTo');

  function createComponent() {
    TestBed.configureTestingModule({
      imports: [UserCommitteesComponent],
      providers: [
        { provide: CommitteesService, useValue: {} },
        { provide: CommitteeSwitchService, useValue: { switchTo } },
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
    switchTo.calls.reset();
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

  it('switches through the shared committee switch when a button is clicked', () => {
    const fixture = createComponent();
    const buttons = fixture.nativeElement.querySelectorAll('li button') as NodeListOf<HTMLButtonElement>;

    buttons[1].click();

    expect(switchTo).toHaveBeenCalledOnceWith(south.committee);
  });

  it('shows the empty message when the user has no committees', () => {
    const fixture = createComponent();
    TestBed.inject(CommitteeState).userCommittees.set([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No hay comités disponibles.');
  });
});
