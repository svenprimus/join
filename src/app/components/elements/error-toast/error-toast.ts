import { Component, effect, ElementRef, inject, viewChild } from '@angular/core';
import { ErrorService } from '../../../services/error-service';

@Component({
    imports: [],
    selector: 'app-error-toast',
    styleUrl: './error-toast.scss',
    templateUrl: './error-toast.html',
})
export class ErrorToast {
    private readonly errorService = inject(ErrorService);
    private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('errorDialog');

    /**
     * Observes changes to the dialog service state
     * and updates the dialog visibility accordingly.
     */
    constructor() {
        effect(() => {
            this.openClose();
        });
    }

    /**
     * Opens or closes the task dialog depending on the current dialog state.
     * Clears the task form before opening and delays closing to allow
     * the closing animation to finish.
     */
    openClose() {
        const isOpen = this.errorService.isVisible();
        const dialogRef = this.dialog();
        if (!dialogRef) return;

        const element = dialogRef.nativeElement;
        if (isOpen && !element.open) {
            element.showModal();
        }
        if (!isOpen && element.open) {
            setTimeout(() => {
                element.close();
            }, 300);
        }
    }
}
