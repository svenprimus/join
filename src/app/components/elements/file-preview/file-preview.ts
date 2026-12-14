import { Component, inject, input, output } from '@angular/core';
import { IImageAttachment } from '../../../interfaces/iattachement';
import { StorageService } from '../../../services/storage-service';
import { ContactDialog } from '../../../services/contact-dialog';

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
    clickedId = output<number>();

    storageService = inject(StorageService);
    dialogService = inject(ContactDialog);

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
        this.storageService.invokeLink(fullImg);
    }
}
