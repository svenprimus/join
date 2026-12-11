import { Component, inject, input, output } from '@angular/core';
import { IImageAttachment } from '../../../interfaces/iattachement';
import { StorageService } from '../../../services/storage-service';
import { ContactDialog } from '../../../services/contact-dialog';
import { ViewerService } from '../../../services/viewer-service';

@Component({
    imports: [],
    selector: 'app-file-preview',
    styleUrl: './file-preview.scss',
    templateUrl: './file-preview.html',
})
export class FilePreview {
    image = input.required<IImageAttachment>();
    deletable = input<boolean>(false);
    downloadable = input<boolean>(false);

    clickedDelete = output<number>();

    storageService = inject(StorageService);
    dialogService = inject(ContactDialog);
    viewerService = inject(ViewerService);

    deleteFile() {
        this.clickedDelete.emit(this.image().id);
    }

    /**
     * Download file, either download full (non-thumbnail) file from storage, if task is valid, or download current
     * loaded file, e.g. if we still dont have a valid task id
     * @param id id of the file within the task
     */
    async downloadFile(): Promise<void> {
        const task = this.dialogService.selectedTask();
        let fullImg = this.image();
        if (!fullImg) return;

        if (task) {
            const blob = await this.storageService.download(`blob/${task.id}/${fullImg.id}/${fullImg.name}`);
            fullImg.blob = blob ?? fullImg.blob;
        }
        this.invokeLink(fullImg);
    }

    invokeLink(file: IImageAttachment) {
        const url = URL.createObjectURL(file.blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = file.name;
        link.click();
        URL.revokeObjectURL(url);
    }

    openViewer() {
        // TODO
    }
}
