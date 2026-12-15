import { Component, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { ViewerService } from '../../services/viewer-service';
import { Spinner } from '../elements/spinner/spinner';

@Component({
    imports: [Spinner],
    selector: 'app-viewer',
    styleUrl: './viewer.scss',
    templateUrl: './viewer.html',
})
export class Viewer {
    private readonly viewerService = inject(ViewerService);
    private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('viewer');
    private readonly zoom = signal<number>(1);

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
            this.zoom.set(1);
            element.showModal();
        }
        if (!this.viewerService.isOpen() && element.open) {
            setTimeout(() => {
                element.close();
            }, 300);
        }
    }

    /**
     * Takes current image size and stringify it
     * @returns string formatted in kB or MB
     */
    getSizeString(): string {
        const bytes = this.viewerService.image()?.size;
        if (!bytes) return `... kB`;
        if (bytes >= 1024 * 1024) {
            return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
        }
        return `${(bytes / 1024).toFixed(2)} kB`;
    }

    /**
     * Increase zoom factor
     */
    zoomIn() {
        this.zoom.set(this.zoom() * 1.2);
    }

    /**
     * Reduce zoom factor
     */
    zoomOut() {
        this.zoom.set(this.zoom() * 0.8);
    }
}
