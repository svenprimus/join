import { Component, input, output } from '@angular/core';
import { FilePreview } from '../file-preview/file-preview';
import { IImageAttachment } from '../../../interfaces/iattachement';

@Component({
    imports: [FilePreview],
    selector: 'app-filepreview',
    styleUrl: './filepreview.scss',
    templateUrl: './filepreview.html',
})
export class Filepreview {
    images = input<IImageAttachment[]>([]);
    deletable = input<boolean>(false);
    downloadable = input<boolean>(false);

    clickedDelete = output<number>();
    clickedDownload = output<number>();

    delegateDownloadFile(id: number) {
        this.clickedDownload.emit(id);
    }

    delegateDeleteFile(id: number) {
        this.clickedDelete.emit(id);
    }
}
