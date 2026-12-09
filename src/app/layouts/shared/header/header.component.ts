import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { UserState } from '@/features/users/states/user.state';
import { AuthService } from '@/core/services/auth.service';
import { SessionService } from '@/core/services/session.service';
import { CommitteeMembership } from '@/features/committees/interfaces/committee-membership.interface';
import { CommitteeSwitchService } from '@/features/committees/services/committee-switch.service';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { HeaderItem } from '../interfaces/header-item.interface';

@Component({
  standalone: true,
  selector: 'app-header',
  imports: [RouterLink],
  templateUrl: './header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);

  private readonly committeeSwitch = inject(CommitteeSwitchService);

  readonly authService = inject(AuthService);
  readonly userState = inject(UserState);
  readonly committeeState = inject(CommitteeState);

  role = computed(() => (this.userState.user()?.roles.includes('admin') ? 'Administrador' : 'Usuario'));
  userName = computed(() => this.userState.user()?.email.split('@')[0] ?? '');

  toggleSidebarEvent = output<void>();
  committeeName = input<string>();
  unreadNotifications = 3;

  dropdownOpen = signal(false);
  committeeListOpen = signal(false);

  canSwitchCommittee = computed(() => this.committeeState.userCommittees().length > 1);

  headerItems = input.required<HeaderItem[]>();

  isActiveCommittee(membership: CommitteeMembership): boolean {
    return this.committeeState.committee()?.id === membership.committee.id;
  }

  toggleCommitteeList(): void {
    this.committeeListOpen.update((v) => !v);
  }

  closeCommitteeList(): void {
    this.committeeListOpen.set(false);
  }

  switchCommittee(membership: CommitteeMembership): void {
    this.closeCommitteeList();
    this.committeeSwitch.switchTo(membership.committee);
  }

  toggleSidebar(): void {
    this.toggleSidebarEvent.emit();
  }

  toggleDropdown(): void {
    this.dropdownOpen.update((v) => !v);
  }

  closeDropdown(): void {
    this.dropdownOpen.set(false);
  }

  logout(): void {
    this.session.clear();
    this.router.navigate(['/auth/login']);
  }
}
