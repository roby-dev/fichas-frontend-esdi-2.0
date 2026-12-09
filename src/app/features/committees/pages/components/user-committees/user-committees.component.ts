import { CommitteeState } from '@/features/committees/states/committee.state';
import { CommitteeMembership } from '@/features/committees/interfaces/committee-membership.interface';
import { CommitteeSwitchService } from '@/features/committees/services/committee-switch.service';
import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

@Component({
  standalone: true,
  selector: 'app-user-committees',
  imports: [NgClass],
  templateUrl: './user-committees.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserCommitteesComponent {
  private readonly committeeSwitch = inject(CommitteeSwitchService);

  readonly committeeState = inject(CommitteeState);

  isActive(membership: CommitteeMembership): boolean {
    return this.committeeState.committee()?.id === membership.committee.id;
  }

  selectCommittee(membership: CommitteeMembership) {
    this.committeeSwitch.switchTo(membership.committee);
  }
}
