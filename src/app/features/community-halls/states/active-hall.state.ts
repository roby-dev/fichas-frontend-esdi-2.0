import { ACTIVE_HALL_KEY_PREFIX } from '@/core/constants/constants';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { computed, inject, Injectable, signal } from '@angular/core';
import { CommunityHallState } from './community-hall.state';

/**
 * Recuerda el local comunal elegido en cada comité para compartirlo entre pantallas.
 */
@Injectable({ providedIn: 'root' })
export class ActiveHallState {
  private readonly committeeState = inject(CommitteeState);
  private readonly hallState = inject(CommunityHallState);
  private readonly revision = signal(0);

  readonly hallId = computed<string | null>(() => {
    this.revision();
    const committeeId = this.committeeState.committee()?.id;
    if (!committeeId) return null;

    const halls = this.hallState.communityHalls();
    const remembered = localStorage.getItem(this.storageKey(committeeId));
    if (remembered && halls.some((hall) => hall.id === remembered)) return remembered;

    return halls.length === 1 ? halls[0].id : null;
  });

  /**
   * Guarda el local elegido para el comité activo; un valor vacío lo olvida.
   */
  select(hallId: string): void {
    const committeeId = this.committeeState.committee()?.id;
    if (!committeeId) return;

    if (hallId) {
      localStorage.setItem(this.storageKey(committeeId), hallId);
    } else {
      localStorage.removeItem(this.storageKey(committeeId));
    }
    this.revision.update((value) => value + 1);
  }

  /**
   * Olvida el local recordado de todos los comités.
   */
  clear(): void {
    for (let index = localStorage.length - 1; index >= 0; index--) {
      const key = localStorage.key(index);
      if (key?.startsWith(ACTIVE_HALL_KEY_PREFIX)) localStorage.removeItem(key);
    }
    this.revision.update((value) => value + 1);
  }

  private storageKey(committeeId: string): string {
    return `${ACTIVE_HALL_KEY_PREFIX}${committeeId}`;
  }
}
