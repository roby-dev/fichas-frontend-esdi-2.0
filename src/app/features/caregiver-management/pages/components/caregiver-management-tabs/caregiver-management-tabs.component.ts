import { CaregiverManagementMode } from '../../../interfaces/caregiver-management-mode.interface';
import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { CaregiverRosterComponent } from '../caregiver-roster/caregiver-roster.component';
import { ScheduleVersionListComponent } from '../schedule-version-list/schedule-version-list.component';
import { AssistedMarkFormComponent } from '../assisted-mark-form/assisted-mark-form.component';
import { ReportViewComponent } from '../report-view/report-view.component';
import { ExceptionViewComponent } from '../exception-view/exception-view.component';
import { CorrectionViewComponent } from '../correction-view/correction-view.component';
import AssignmentHistoryViewComponent from '../assignment-history-view/assignment-history-view.component';

export type CaregiverManagementSection =
  | 'caregivers'
  | 'historial'
  | 'horarios'
  | 'asistencias'
  | 'reportes'
  | 'excepciones'
  | 'correcciones';

interface CaregiverManagementTab {
  readonly id: CaregiverManagementSection;
  readonly label: string;
}

@Component({
  standalone: true,
  selector: 'app-caregiver-management-tabs',
  imports: [
    NgClass,
    CaregiverRosterComponent,
    AssignmentHistoryViewComponent,
    ScheduleVersionListComponent,
    AssistedMarkFormComponent,
    ReportViewComponent,
    ExceptionViewComponent,
    CorrectionViewComponent,
  ],
  templateUrl: './caregiver-management-tabs.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CaregiverManagementTabsComponent {
  mode = input.required<CaregiverManagementMode>();
  activeSection = signal<CaregiverManagementSection>('caregivers');

  readonly tabs: readonly CaregiverManagementTab[] = [
    { id: 'caregivers', label: 'Madres cuidadoras' },
    { id: 'historial', label: 'Historial' },
    { id: 'horarios', label: 'Horarios' },
    { id: 'asistencias', label: 'Marcado asistido' },
    { id: 'reportes', label: 'Reportes' },
    { id: 'excepciones', label: 'Excepciones' },
    { id: 'correcciones', label: 'Correcciones' },
  ];

  setSection(section: CaregiverManagementSection): void {
    this.activeSection.set(section);
  }
}
