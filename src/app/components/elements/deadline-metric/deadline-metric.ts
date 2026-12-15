import { Component, input } from '@angular/core';
import { ITask } from '../../../interfaces/itask';

@Component({
    imports: [],
    selector: 'app-deadline-metric',
    styleUrl: './deadline-metric.scss',
    templateUrl: './deadline-metric.html',
})
export class DeadlineMetric {
    readonly incomingPriorityDiversity = input<number>();
    readonly incomingDate = input<string>();
    readonly incomingLowPrioTasks = input<ITask[]>([]);
    readonly incomingMedPrioTasks = input<ITask[]>([]);
    readonly incomingHiPrioTasks = input<ITask[]>([]);
    readonly isParentHovered = input<boolean>(false);
}
