import { Component, input, model, output } from '@angular/core';
import { FilePreview } from '../file-preview/file-preview';
import { IImageAttachment } from '../../../interfaces/iattachement';

@Component({
    imports: [FilePreview],
    selector: 'app-filepreview',
    styleUrl: './filepreview.scss',
    templateUrl: './filepreview.html',
})
export class Filepreview {
    images = model<IImageAttachment[]>([]);
    deletable = input<boolean>(false);
    downloadable = input<boolean>(false);
    clickedDelete = output<boolean>();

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
}
