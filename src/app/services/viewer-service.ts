import { inject, Service, signal } from '@angular/core';
import { IImageAttachment } from '../interfaces/iattachement';
import { StorageService } from './storage-service';

@Service()
export class ViewerService {
    isOpen = signal<boolean>(false);
    render = signal<boolean>(false);
    isTimeout = signal<boolean>(false);

    images = signal<IImageAttachment[]>([]);
    image = signal<IImageAttachment | undefined>(undefined);
    initImage = signal<IImageAttachment | undefined>(undefined);
    taskId: number | undefined = undefined;
    timeoutId: number | undefined = undefined;

    storageService = inject(StorageService);

    open(images: IImageAttachment[], id: number, taskId: number | undefined) {
        this.images.set(images);
        this.taskId = taskId;

        this.initImage.set(images.find((image) => image.id === id));
        this.loadImage(this.initImage());
        this.render.set(true);
        this.isOpen.set(true);
    }

    next() {
        const idxCurrent = this.images().findIndex((image) => image.id === this.image()?.id);
        const idxNew = this.images().length > 1 ? (idxCurrent + 1) % this.images().length : 0;
        this.loadImage(this.images()[idxNew]);
    }

    previous() {
        const idxCurrent = this.images().findIndex((image) => image.id === this.image()?.id);
        const idxNew = this.images().length > 1 ? (idxCurrent - 1 + this.images().length) % this.images().length : 0;
        this.loadImage(this.images()[idxNew]);
    }

    clearImage(newInitImage: IImageAttachment | undefined = undefined) {
        const currentImage = this.image();
        if (currentImage) {
            URL.revokeObjectURL(currentImage.previewUrl);
            this.image.set(undefined);
        }
        this.initImage.set(newInitImage);
        clearTimeout(this.timeoutId);
        this.isTimeout.set(false);
    }

    async loadImage(thumbnail: IImageAttachment | undefined) {
        if (!thumbnail) return;
        this.clearImage(thumbnail);
        this.setTimeout();

        if (this.taskId) {
            const image = await this.storageService.getFromBlob(thumbnail, this.taskId);
            this.image.set(image ?? undefined);
        } else {
            this.image.set({
                ...thumbnail,
                previewUrl: URL.createObjectURL(thumbnail.blob),
            });
        }
    }

    setTimeout() {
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

    async downloadFile(): Promise<void> {
        const fullImage = this.image();
        if (fullImage) {
            this.storageService.invokeLink(fullImage);
        }
    }
}
