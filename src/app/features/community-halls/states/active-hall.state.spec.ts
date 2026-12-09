import { ACTIVE_HALL_KEY_PREFIX } from '@/core/constants/constants';
import { CommitteesService } from '@/features/committees/services/committees.service';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { CommunityHall } from '@/features/community-halls/interfaces/community.interface';
import { CommunityHallsService } from '@/features/community-halls/services/community-halls.service';
import { TestBed } from '@angular/core/testing';
import { ActiveHallState } from './active-hall.state';
import { CommunityHallState } from './community-hall.state';

describe('ActiveHallState', () => {
  const north = { id: 'c-1', name: 'Comité Norte', committeeId: 'CG-1' };
  const south = { id: 'c-2', name: 'Comité Sur', committeeId: 'CG-2' };
  const hall = (id: string) => ({ id, name: `Local ${id}`, localId: id, committeeRef: 'x', committee: {} }) as unknown as CommunityHall;

  let active: ActiveHallState;
  let committeeState: CommitteeState;
  let hallState: CommunityHallState;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: CommitteesService, useValue: {} },
        { provide: CommunityHallsService, useValue: {} },
      ],
    });
    active = TestBed.inject(ActiveHallState);
    committeeState = TestBed.inject(CommitteeState);
    hallState = TestBed.inject(CommunityHallState);
  });

  afterEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('has no hall when nothing is remembered and the committee has several halls', () => {
    committeeState.committee.set(north);
    hallState.communityHalls.set([hall('h-1'), hall('h-2')]);

    expect(active.hallId()).toBeNull();
  });

  it('selects the only hall of the committee automatically', () => {
    committeeState.committee.set(north);
    hallState.communityHalls.set([hall('h-1')]);

    expect(active.hallId()).toBe('h-1');
  });

  it('has no hall when there is no active committee', () => {
    hallState.communityHalls.set([hall('h-1')]);

    expect(active.hallId()).toBeNull();
  });

  it('remembers the selected hall under the active committee key', () => {
    committeeState.committee.set(north);
    hallState.communityHalls.set([hall('h-1'), hall('h-2')]);

    active.select('h-2');

    expect(active.hallId()).toBe('h-2');
    expect(localStorage.getItem(`${ACTIVE_HALL_KEY_PREFIX}c-1`)).toBe('h-2');
  });

  it('restores a remembered hall once the halls of the committee are loaded', () => {
    localStorage.setItem(`${ACTIVE_HALL_KEY_PREFIX}c-1`, 'h-2');
    committeeState.committee.set(north);

    expect(active.hallId()).toBeNull();

    hallState.communityHalls.set([hall('h-1'), hall('h-2')]);

    expect(active.hallId()).toBe('h-2');
  });

  it('ignores a remembered hall that is not one of the committee halls', () => {
    localStorage.setItem(`${ACTIVE_HALL_KEY_PREFIX}c-1`, 'h-gone');
    committeeState.committee.set(north);
    hallState.communityHalls.set([hall('h-1'), hall('h-2')]);

    expect(active.hallId()).toBeNull();
  });

  it('forgets the hall when the selection is emptied', () => {
    committeeState.committee.set(north);
    hallState.communityHalls.set([hall('h-1'), hall('h-2')]);
    active.select('h-2');

    active.select('');

    expect(active.hallId()).toBeNull();
    expect(localStorage.getItem(`${ACTIVE_HALL_KEY_PREFIX}c-1`)).toBeNull();
  });

  it('keeps one remembered hall per committee and recovers it when coming back', () => {
    committeeState.committee.set(north);
    hallState.communityHalls.set([hall('h-1'), hall('h-2')]);
    active.select('h-2');

    committeeState.committee.set(south);
    hallState.communityHalls.set([hall('h-3'), hall('h-4')]);
    expect(active.hallId()).toBeNull();
    active.select('h-4');

    committeeState.committee.set(north);
    hallState.communityHalls.set([hall('h-1'), hall('h-2')]);

    expect(active.hallId()).toBe('h-2');
    expect(localStorage.getItem(`${ACTIVE_HALL_KEY_PREFIX}c-2`)).toBe('h-4');
  });

  it('removes every remembered hall when cleared', () => {
    committeeState.committee.set(north);
    hallState.communityHalls.set([hall('h-1'), hall('h-2')]);
    active.select('h-2');
    localStorage.setItem(`${ACTIVE_HALL_KEY_PREFIX}c-2`, 'h-4');
    localStorage.setItem('unrelated', 'keep');

    active.clear();

    expect(active.hallId()).toBeNull();
    expect(localStorage.getItem(`${ACTIVE_HALL_KEY_PREFIX}c-1`)).toBeNull();
    expect(localStorage.getItem(`${ACTIVE_HALL_KEY_PREFIX}c-2`)).toBeNull();
    expect(localStorage.getItem('unrelated')).toBe('keep');
  });
});
