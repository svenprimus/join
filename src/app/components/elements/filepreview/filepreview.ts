import { Component, inject, input, model, output } from '@angular/core';
import { FilePreview } from '../file-preview/file-preview';
import { IImageAttachment } from '../../../interfaces/iattachement';
import { ViewerService } from '../../../services/viewer-service';

@Component({
    imports: [FilePreview],
    selector: 'app-filepreview',
    styleUrl: './filepreview.scss',
    templateUrl: './filepreview.html',
})
export class Filepreview {
    readonly images = model<IImageAttachment[]>([]);
    readonly deletable = input<boolean>(false);
    readonly downloadable = input<boolean>(false);
    readonly taskId = input<number | undefined>(undefined);
    readonly clickedDelete = output<boolean>();

    private readonly viewerService = inject(ViewerService);

    /**
     * Delete local file by ID from current images array and notify output
     * @param id 
     */
    deleteFile(id: number) {
        this.images.update((images) => {
            const image = images.find((image) => image.id === id);

            if (image) {
                URL.revokeObjectURL(image.previewUrl);
            }

            return images.filter((image) => image.id !== id);
        });
        this.clickedDelete.emit(true);
    }

    /**
     * Open viewer dialog for ID of given images array
     * @param attachmentId 
     */
    openViewer(attachmentId: number) {
        this.viewerService.open(this.images(), attachmentId, this.taskId());
    }
}
