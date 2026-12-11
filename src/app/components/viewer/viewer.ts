import { Component, effect, ElementRef, inject, viewChild } from '@angular/core';
import { ViewerService } from '../../services/viewer-service';

@Component({
    imports: [],
    selector: 'app-viewer',
    styleUrl: './viewer.scss',
    templateUrl: './viewer.html',
})
export class Viewer {
    viewerService = inject(ViewerService);
    dialog = viewChild<ElementRef<HTMLDialogElement>>('viewer');

    /**
     * Creates an effect that reacts to changes in the dialog state
     * and updates the visibility of the viewer dialog.
     */
    constructor() {
        effect(() => {
            this.openClose();
        });
    }
    
    /**
     * Opens or closes the viewer dialog
     */
    openClose() {
        const dialogRef = this.dialog();
        if (!dialogRef) {
            return;
        }
        const element = dialogRef.nativeElement;
        if (this.viewerService.isOpen() && !element.open) {
            element.showModal();
        }
        if (!this.viewerService.isOpen() && element.open) {
            setTimeout(() => {
                element.close();
            }, 300);
        }
    }
}
