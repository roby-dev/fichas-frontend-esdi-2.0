import { SessionService } from '@/core/services/session.service';
import { ChildrenState } from '@/features/children/states/children.state';
import { Committee } from '@/features/committees/interfaces/committee.interface';
import { CommitteesService } from '@/features/committees/services/committees.service';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { CommunityHallState } from '@/features/community-halls/states/community-hall.state';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CommitteeSwitchService } from './committee-switch.service';

describe('CommitteeSwitchService', () => {
  const south = { id: 'c-2', name: 'Comité Sur', committeeId: 'CG-2' } as unknown as Committee;

  let calls: string[];
  let loadCommunityHalls: jasmine.Spy;
  let loadChildren: jasmine.Spy;
  let navigate: jasmine.Spy;

  function createService(): CommitteeSwitchService {
    TestBed.configureTestingModule({
      providers: [
        { provide: CommitteesService, useValue: {} },
        { provide: SessionService, useValue: { clearCommitteeScope: () => calls.push('clearCommitteeScope') } },
        { provide: CommunityHallState, useValue: { loadCommunityHalls } },
        { provide: ChildrenState, useValue: { loadChildren } },
        { provide: Router, useValue: { navigate } },
      ],
    });
    const state = TestBed.inject(CommitteeState);
    spyOn(state, 'setCommittee').and.callFake(() => {
      calls.push('setCommittee');
    });
    return TestBed.inject(CommitteeSwitchService);
  }

  beforeEach(() => {
    localStorage.clear();
    calls = [];
    loadCommunityHalls = jasmine.createSpy('loadCommunityHalls').and.callFake(() => {
      calls.push('loadCommunityHalls');
      return of([]);
    });
    loadChildren = jasmine.createSpy('loadChildren').and.callFake(() => {
      calls.push('loadChildren');
      return of([]);
    });
    navigate = jasmine.createSpy('navigate');
  });

  afterEach(() => TestBed.resetTestingModule());

  it('clears the previous committee scope before selecting the new committee and reloading its data', () => {
    createService().switchTo(south);

    expect(calls).toEqual(['clearCommitteeScope', 'setCommittee', 'loadCommunityHalls', 'loadChildren']);
  });

  it('selects the requested committee', () => {
    const service = createService();

    service.switchTo(south);

    expect(TestBed.inject(CommitteeState).setCommittee).toHaveBeenCalledWith(south);
  });

  it('lands on the user dashboard', () => {
    createService().switchTo(south);

    expect(navigate).toHaveBeenCalledWith(['/user/dashboard']);
  });

  it('still lands on the dashboard when reloading the data fails', () => {
    loadChildren.and.returnValue(throwError(() => new Error('boom')));

    expect(() => createService().switchTo(south)).not.toThrow();
    expect(navigate).toHaveBeenCalledWith(['/user/dashboard']);
  });
});
