import { inject, Service, signal } from '@angular/core';
import { IImageAttachment } from '../interfaces/iattachement';
import { StorageService } from './storage-service';
import { TasksService } from './tasks-service';

@Service()
export class ViewerService {
    readonly isOpen = signal<boolean>(false);
    readonly image = signal<IImageAttachment | undefined>(undefined);

    readonly render = signal<boolean>(false);
    readonly isTimeout = signal<boolean>(false);
    readonly images = signal<IImageAttachment[]>([]);
    readonly initImage = signal<IImageAttachment | undefined>(undefined);
    private taskId: number | undefined = undefined;
    private timeoutId: number | undefined = undefined;

    private readonly storageService = inject(StorageService);
    private readonly taskService = inject(TasksService);

    /**
     * Take an array of images with their task id, download the higher quality version of that image (if not already)
     * and open viewer dialog
     * @param images IImageAttachment[] - containing image to view and their neighbors
     * @param id number - id (not index) of image to show, inside of images
     * @param taskId number | undefined) - id of relevent task, or undefined, if attachment is local only
     */
    open(images: IImageAttachment[], id: number, taskId: number | undefined) {
        this.images.set(images);
        this.taskId = taskId;

        this.initImage.set(images.find((image) => image.id === id));
        this.loadImage(this.initImage());
        this.render.set(true);
        this.isOpen.set(true);
    }

    /**
     * Inside images, search for next image to display and eventually download the high quality version before display.
     * If there is no next image, it will cycle the array.
     */
    next() {
        const idxCurrent = this.images().findIndex((image) => image.id === this.image()?.id);
        const idxNew = this.images().length > 1 ? (idxCurrent + 1) % this.images().length : 0;
        this.loadImage(this.images()[idxNew]);
    }

    /**
     * Inside images, search for previous image to display and eventually download the high quality version before.
     * If there is no previous image, it will cycle the array.
     */
    previous() {
        const idxCurrent = this.images().findIndex((image) => image.id === this.image()?.id);
        const idxNew = this.images().length > 1 ? (idxCurrent - 1 + this.images().length) % this.images().length : 0;
        this.loadImage(this.images()[idxNew]);
    }

    /**
     * Revoke object URL and unset local image. E.g. while next one is loading this will get us a loading spinner.
     * @param newInitImage
     */
    private clearImage(newInitImage: IImageAttachment | undefined = undefined) {
        const currentImage = this.image();
        if (currentImage) {
            URL.revokeObjectURL(currentImage.previewUrl);
            this.image.set(undefined);
        }
        this.initImage.set(newInitImage);
        clearTimeout(this.timeoutId);
        this.isTimeout.set(false);
    }

    /**
     * Download higher quality version of image to be shown, and create object URL.
     * If nothing happens after timeout, we will show a hint about long loading time.
     * @param thumbnail IImageAttachment | undefined - image to show
     * @returns void
     */
    private async loadImage(thumbnail: IImageAttachment | undefined) {
        if (!thumbnail) return;
        this.clearImage(thumbnail);
        this.setTimeout();

        if (this.taskId) {
            const task = this.taskService.getTaskPerId(this.taskId);
            const image = await this.storageService.getFromBase64(thumbnail, task);
            this.image.set(image ?? undefined);
        } else {
            this.image.set({
                ...thumbnail,
                previewUrl: URL.createObjectURL(thumbnail.blob),
            });
        }
    }

    /**
     * Set 15s timeout. If image is not defined by then, we will set timeout trigger to true.
     */
    private setTimeout() {
        this.timeoutId = setTimeout(() => {
            if (!this.image()) {
                this.isTimeout.set(true);
            }
        }, 15000);
    }

    /**
     * Handles the closing event of the viewer-dialog
     */
    onDialogClose() {
        if (this.isOpen()) {
            this.isOpen.set(false);
            setTimeout(() => {
                this.render.set(false);
                this.images.set([]);
                this.image.set(undefined);
                this.initImage.set(undefined);
                this.taskId = undefined;
            }, 300);
        }
    }

    /**
     * Create download link for current image.
     */
    async downloadFile(): Promise<void> {
        const fullImage = this.image();
        if (fullImage) {
            this.storageService.invokeLink(fullImage);
        }
    }

    /**
     * Takes current image size and stringify it
     * @returns string formatted in kB or MB
     */
    getSizeString(bytes: number | undefined): string {
        if (!bytes) return `... kB`;
        if (bytes >= 1024 * 1024) {
            return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
        }
        return `${(bytes / 1024).toFixed(2)} kB`;
    }
}
