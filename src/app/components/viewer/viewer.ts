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
    private readonly scrollWrapper = viewChild.required<ElementRef<HTMLElement>>('scrollWrapper');

    isDragging = false;
    startX = 0;
    startY = 0;
    scrollLeft = 0;
    scrollTop = 0;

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

    /**
     * Start dragging the image within the scrollWrapper. Snapshot current position and pointer id.
     * @param event PointerEvent
     */
    startDragging(event: PointerEvent): void {
        const wrapper = this.scrollWrapper().nativeElement;
        wrapper.setPointerCapture(event.pointerId);
        this.isDragging = true;
        this.startX = event.pageX;
        this.startY = event.pageY;
        this.scrollLeft = wrapper.scrollLeft;
        this.scrollTop = wrapper.scrollTop;
    }

    /**
     * Get relative pointer position and adapt current scroll position.
     * @param event PointerEvent
     * @returns void
     */
    drag(event: PointerEvent): void {
        if (!this.isDragging) return;
        event.preventDefault();
        const wrapper = this.scrollWrapper().nativeElement;
        wrapper.scrollTo({
            left: this.scrollLeft - (event.pageX - this.startX),
            top: this.scrollTop - (event.pageY - this.startY),
            behavior: 'instant',
        });
    }

    /**
     * Release current pointer capture.
     * @param event PointerEvent
     */
    stopDragging(event: PointerEvent): void {
        this.isDragging = false;
        const wrapper = this.scrollWrapper().nativeElement;
        if (wrapper.hasPointerCapture(event.pointerId)) {
            wrapper.releasePointerCapture(event.pointerId);
        }
    }
}
