import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { ContactDialog } from '../../../services/contact-dialog';
import { Tasklabel } from '../../elements/task-label/task-label';
import { ITask } from '../../../interfaces/itask';
import { IcContact } from '../../elements/ic-contact/ic-contact';
import { ContactService } from '../../../services/contact-service';
import { TasksService } from '../../../services/tasks-service';
import { Task } from '../../models/task';
import { TitleCasePipe } from '@angular/common';
import { Toast, ToastType } from '../../../services/toast';
import { Filepreview } from '../../elements/filepreview/filepreview';
import { StorageService } from '../../../services/storage-service';
import { Spinner } from '../../elements/spinner/spinner';

@Component({
    imports: [Tasklabel, IcContact, TitleCasePipe, Filepreview, Spinner],
    selector: 'app-detail-view',
    styleUrl: './detail-view.scss',
    templateUrl: './detail-view.html',
})
export class DetailView {
    private readonly contactService = inject(ContactService);
    private readonly taskService = inject(TasksService);
    private readonly dialogService = inject(ContactDialog);
    private readonly toastService = inject(Toast);
    private readonly storageService = inject(StorageService);

    private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('taskdetail');
    private readonly task = computed(() => this.dialogService.selectedTask());
    private readonly isDeleting = signal<boolean>(false);
    
    private subtaskUpdateQueue: Promise<void> = Promise.resolve();

    /**
     * Returns all users assigned to the currently selected task.
     * Returns an empty array if no task is selected.
     */
    assignedUsers = computed(() => {
        const task = this.task();
        if (!task) {
            return [];
        }
        const users = this.contactService.users();
        return task.user_ids.map((id) => users.find((user) => user.id === id)).filter((user) => user !== undefined);
    });

    /**
     * Creates an effect that reacts to changes in the dialog state
     * and updates the visibility of the task detail dialog.
     */
    constructor() {
        effect(() => {
            this.openClose();
        });
    }

    /**
     * Opens or closes the task detail dialog depending on its current state
     * and the active dialog mode.
     */
    openClose() {
        const isOpen = this.dialogService.isOpen() && this.dialogService.mode() === 'task';
        const dialogRef = this.dialog();
        if (!dialogRef) {
            return;
        }
        const element = dialogRef.nativeElement;
        if (isOpen && !element.open) {
            this.loadThumbnails();
            element.showModal();
        }
        if (!isOpen && element.open) {
            setTimeout(() => {
                element.close();
            }, 300);
        }
    }

    /**
     * Clear current thumbnails and load fresh set from storage
     */
    loadThumbnails() {
        const task = this.task();

        this.storageService.thumbnails.set([]);
        if (!task) {
            return;
        }

        this.storageService.loadThumbnails(task.id, task.attachments);
    }

    /**
     * Handles the closing event of the task detail dialog.
     * Prevents closing when the dialog is switching to edit-task mode.
     */
    onDialogClose() {
        if (this.dialogService.mode() === 'edit-task') {
            return;
        }
        this.dialogService.close();
    }

    /**
     * Deletes a task from the database and closes the detail dialog.
     *
     * @param id - ID of the task to be deleted.
     */
    async deleteApiTask(id: number) {
        this.isDeleting.set(true);
        this.toastService.setTypeMatch(ToastType.deleteTask);
        await this.taskService.deleteApiTask(id);
        this.dialogService.close();
        this.isDeleting.set(false);
    }

    /**
     * Toggles the completion status of a subtask and updates the selected task.
     * Queues database updates to ensure they are processed sequentially.
     *
     * @param task - Task containing the subtask to be updated.
     * @param index - Index of the subtask in the task's subtask array.
     * @param event - Change event from the subtask checkbox.
     */
    async toggleSubtask(task: ITask, index: number, event: Event) {
        const checkbox = event.target as HTMLInputElement;
        const updatedSubtasks = task.subtasks.map((subtask, i) =>
            i === index ? { ...subtask, completed: checkbox.checked } : subtask
        );
        const updatedTask = {
            ...task,
            subtasks: updatedSubtasks,
        };
        this.dialogService.selectedTask.set(updatedTask);
        this.subtaskUpdateQueue = this.subtaskUpdateQueue.then(() =>
            this.taskService.editApiTask(new Task(updatedTask))
        );
        await this.subtaskUpdateQueue;
    }
}
