import { Component, input, output } from '@angular/core';

@Component({
    imports: [],
    selector: 'app-file-preview',
    styleUrl: './file-preview.scss',
    templateUrl: './file-preview.html',
})
export class FilePreview {
    deletable = input<boolean>(false);
    downloadable = input<boolean>(false);
    src = input<string>('');
    alt = input<string>('');
    id = input.required<number>();
    clickedDelete = output<number>();
    clickedDownload = output<number>();

    delegateDownloadFile() {
        this.clickedDownload.emit(this.id());
    }

    delegateDeleteFile() {
        this.clickedDelete.emit(this.id());
    }
}
