import { SessionService } from '@/core/services/session.service';
import { ChildrenState } from '@/features/children/states/children.state';
import { CommitteeMembership } from '@/features/committees/interfaces/committee-membership.interface';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { CommunityHallState } from '@/features/community-halls/states/community-hall.state';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { EMPTY, catchError, forkJoin } from 'rxjs';

/**
 * Cambia el comité activo del usuario y recarga los datos que dependen de él.
 */
@Injectable({ providedIn: 'root' })
export class CommitteeSwitchService {
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly committeeState = inject(CommitteeState);
  private readonly communityHallState = inject(CommunityHallState);
  private readonly childrenState = inject(ChildrenState);

  /**
   * Limpia el estado del comité anterior, selecciona el nuevo y vuelve al resumen.
   */
  switchTo(committee: CommitteeMembership['committee']): void {
    this.session.clearCommitteeScope();
    this.committeeState.setCommittee(committee);
    forkJoin([this.communityHallState.loadCommunityHalls(), this.childrenState.loadChildren()])
      .pipe(catchError(() => EMPTY))
      .subscribe();
    this.router.navigate(['/user/dashboard']);
  }
}
