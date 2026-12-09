import { ServerClockService } from '@/core/services/server-clock.service';
import { CaregiverManagementMode } from '../../../interfaces/caregiver-management-mode.interface';
import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { CommunityHall } from '@/features/community-halls/interfaces/community.interface';
import { ActiveHallState } from '@/features/community-halls/states/active-hall.state';
import { AdminCommunityHallState } from '@/features/community-halls/states/admin-community-hall.state';
import { CommunityHallState } from '@/features/community-halls/states/community-hall.state';
import { CommitteeState } from '@/features/committees/states/committee.state';
import { CaregiverExceptionState } from '../../../states/caregiver-exception.state';
import { CaregiverService } from '../../../services/caregiver.service';
import { CaregiverMotherResponse } from '../../../interfaces/caregiver-mother.interface';
import { AdminCaregiverState } from '../../../states/admin-caregiver.state';
import { CaregiverState } from '../../../states/caregiver.state';
import { ButtonComponent } from '@/features/shared/components/button/button.component';
import { ModalComponent } from '@/features/shared/components/modal/modal.component';
import { AuthService } from '@/core/services/auth.service';
import { switchMap } from 'rxjs';

type ExceptionKind = 'holiday' | 'day_off' | 'permission' | 'justification';
type ExceptionScope = 'hall' | 'caregiver';

@Component({
  standalone: true,
  selector: 'app-exception-view',
  imports: [ButtonComponent, ModalComponent],
  templateUrl: './exception-view.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExceptionViewComponent implements OnInit {
  private readonly serverClock = inject(ServerClockService);

  private readonly exceptionState = inject(CaregiverExceptionState);
  private readonly adminHallState = inject(AdminCommunityHallState);
  private readonly userHallState = inject(CommunityHallState);
  private readonly activeHall = inject(ActiveHallState);
  private readonly committeeState = inject(CommitteeState);
  private readonly caregiverService = inject(CaregiverService);
  private readonly adminState = inject(AdminCaregiverState);
  private readonly userState = inject(CaregiverState);
  readonly authService = inject(AuthService);

  mode = input.required<CaregiverManagementMode>();

  // Filters
  private readonly adminHallId = signal('');
  readonly selectedHallId = computed(() =>
    this.mode() === 'admin' ? this.adminHallId() : (this.activeHall.hallId() ?? ''),
  );
  selectedDate = signal(this.todayString());

  // Create modal
  isCreateOpen = signal(false);
  createScope = signal<ExceptionScope>('hall');
  createKind = signal<ExceptionKind>('holiday');
  createCaregiverId = signal('');
  createBlockId = signal('');
  createReason = signal('');
  createSubmitted = signal(false);

  // State
  readonly exceptions = this.exceptionState.exceptions;
  readonly isLoading = this.exceptionState.isLoading;
  readonly isSaving = this.exceptionState.isSaving;
  readonly error = this.exceptionState.error;
  readonly saveError = this.exceptionState.saveError;

  readonly halls = computed(() => this.activeHallState().communityHalls());
  readonly caregivers = computed(() => this.activeState().data());

  exceptionKinds: { value: ExceptionKind; label: string }[] = [
    { value: 'holiday', label: 'Feriado' },
    { value: 'day_off', label: 'Día no laborable' },
    { value: 'permission', label: 'Permiso' },
    { value: 'justification', label: 'Justificación' },
  ];

  constructor() {
    effect(() => {
      if (this.selectedHallId()) untracked(() => this.loadExceptions());
    });
  }

  ngOnInit(): void {
    this.loadHalls();
    this.loadCaregivers();
  }

  onHallChange(event: Event): void {
    const hallId = (event.target as HTMLSelectElement).value;
    if (this.mode() === 'admin') {
      this.adminHallId.set(hallId);
    } else {
      this.activeHall.select(hallId);
    }
  }

  onDateChange(event: Event): void {
    this.selectedDate.set((event.target as HTMLInputElement).value);
    this.loadExceptions();
  }

  loadExceptions(): void {
    const hallId = this.selectedHallId();
    const date = this.selectedDate();
    if (!hallId || !date) return;
    this.exceptionState.loadHallExceptions(hallId, date);
  }

  openCreate(): void {
    this.createScope.set('hall');
    this.createKind.set('holiday');
    this.createCaregiverId.set('');
    this.createBlockId.set('');
    this.createReason.set('');
    this.createSubmitted.set(false);
    this.isCreateOpen.set(true);
  }

  closeCreate(): void {
    this.isCreateOpen.set(false);
  }

  onCreateSubmit(): void {
    this.createSubmitted.set(true);
    const reason = this.createReason().trim();
    if (!reason) return;

    const request = {
      scope: this.createScope(),
      communityHallId: this.selectedHallId(),
      caregiverId: this.createScope() === 'caregiver' ? this.createCaregiverId() : undefined,
      localDate: this.selectedDate(),
      blockId: this.createBlockId() || undefined,
      kind: this.createKind(),
      reason,
    };

    this.exceptionState.createException(request);
    this.closeCreate();
    setTimeout(() => this.loadExceptions(), 500);
  }

  kindLabel(kind: string): string {
    const found = this.exceptionKinds.find((k) => k.value === kind);
    return found?.label ?? kind;
  }

  kindCls(kind: string): string {
    const base = 'inline-flex rounded-full px-2 py-0.5 text-xs font-medium ';
    switch (kind) {
      case 'holiday': return base + 'bg-red-100 text-red-700';
      case 'day_off': return base + 'bg-orange-100 text-orange-700';
      case 'permission': return base + 'bg-blue-100 text-blue-700';
      case 'justification': return base + 'bg-purple-100 text-purple-700';
      default: return base + 'bg-gray-100 text-gray-700';
    }
  }

  scopeLabel(scope: string): string {
    return scope === 'hall' ? 'Local' : 'Cuidadora';
  }

  private todayString(): string {
    return this.serverClock.today();
  }

  private loadHalls(): void {
    const state = this.activeHallState();
    if (state.communityHalls().length === 0) {
      state.loadCommunityHalls().subscribe({ error: () => undefined });
    }
  }

  private loadCaregivers(): void {
    this.activeState().loadCaregivers().subscribe({ error: () => undefined });
  }

  private activeHallState(): {
    communityHalls: () => CommunityHall[];
    loadCommunityHalls: () => import('rxjs').Observable<CommunityHall[]>;
  } {
    return this.mode() === 'admin' ? this.adminHallState : this.userHallState;
  }

  private activeState(): {
    data: () => CaregiverMotherResponse[];
    loadCaregivers: () => import('rxjs').Observable<CaregiverMotherResponse[]>;
  } {
    return this.mode() === 'admin' ? this.adminState : this.userState;
  }
}
