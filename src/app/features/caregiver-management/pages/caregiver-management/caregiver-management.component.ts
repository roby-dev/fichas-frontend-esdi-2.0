import { AuthService } from '@/core/services/auth.service';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CaregiverManagementMode } from '../../interfaces/caregiver-management-mode.interface';
import { CaregiverManagementTabsComponent } from '../components/caregiver-management-tabs/caregiver-management-tabs.component';

@Component({
  standalone: true,
  selector: 'app-caregiver-management',
  imports: [CaregiverManagementTabsComponent],
  templateUrl: './caregiver-management.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class CaregiverManagementComponent {
  private readonly authService = inject(AuthService);

  readonly mode: CaregiverManagementMode = this.authService.isAdmin() ? 'admin' : 'user';
}
