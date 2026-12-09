import { Component, input } from '@angular/core';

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

    downloadFile() {
        // TODO
    }

    deleteFile() {
        // TODO
    }
}
