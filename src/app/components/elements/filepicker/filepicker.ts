import { Component, inject, input, model, signal } from '@angular/core';
import { ErrorService } from '../../../services/error-service';
import { IImageAttachment } from '../../../interfaces/iattachement';
import { IdGenerator } from '../../../services/id-generator';
import { CompressService } from '../../../services/compress-service';

@Component({
    imports: [],
    selector: 'app-filepicker',
    styleUrl: './filepicker.scss',
    templateUrl: './filepicker.html',
})
export class Filepicker {
    errorService = inject(ErrorService);
    compressService = inject(CompressService);
    idService = inject(IdGenerator);
    isDragover = signal<'idle' | 'valid' | 'invalid'>('idle');
    useIdBaseFromExisting = input<boolean>(false);
    hoverable: boolean = window.matchMedia('(hover: hover)').matches;
    private allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    private maxSizeTotal = 1 * 1024 * 1024;
    private maxSizeSingle = 10 * 1024 * 1024;

    images = model<IImageAttachment[]>([]);

    /**
     * Process all given files, which includes:
     * - check if every single file is valid (single size and type)
     * - compress each file
     * - check total attachement size to not exceed maxSizeTotal
     * - update images signal
     * - eventually show error message
     * @param files FileList of filepicker or dropzone
     */
    private async processFiles(files: FileList): Promise<void> {
        let error = this.checkFileErrors(files);
        if (error === 'none') {
            let totalSize = this.images().reduce((sum, image) => sum + image.size, 0);
            for (const file of Array.from(files)) {
                const blob = await this.compressService.compressImage(file, 800, 800, 0.7);
                if (totalSize + blob.size > this.maxSizeTotal) {
                    error = 'totalSize';
                    break;
                }
                totalSize += blob.size;
                this.updateImages(blob, file.name);
            }
        }
        this.showFileError(error);
    }

    /**
     * Update the images array with blob and preview objects.
     * @param blob Blob of image
     * @param name Filename
     */
    updateImages(blob: Blob, name: string): void {
        const previewUrl = URL.createObjectURL(blob);
        this.images.update((current) => [
            ...current,
            {
                id: this.useIdBaseFromExisting() ? this.idService.getNextFrom(this.images()) : this.idService.get(),
                name: `${name.split('.').slice(0, -1).join('.')}.webp`,
                blob,
                previewUrl,
                size: blob.size,
                type: blob.type,
            },
        ]);
    }

    onDragOver(event: DragEvent) {
        event.preventDefault();
        event.stopPropagation();
        const items = Array.from(event.dataTransfer?.items ?? []);
        const allValid = items.every((item) => item.kind === 'file' && this.allowedTypes.includes(item.type));

        this.isDragover.set(allValid ? 'valid' : 'invalid');
    }

    onDragLeave(event: DragEvent) {
        event.preventDefault();
        event.stopPropagation();
        const dropzone = event.currentTarget as HTMLElement;
        const relatedTarget = event.relatedTarget as Node | null;

        if (relatedTarget && dropzone.contains(relatedTarget)) {
            return;
        }
        this.isDragover.set('idle');
    }

    onDrop(event: DragEvent) {
        event.preventDefault();
        event.stopPropagation();
        this.isDragover.set('idle');

        const files = event.dataTransfer?.files;
        if (files) {
            this.processFiles(files);
        }
    }

    onFilesSelected(event: Event) {
        const input = event.target as HTMLInputElement;
        if (input.files) {
            this.processFiles(input.files);
        }
    }

    private checkFileErrors(files: FileList): 'type' | 'size' | 'totalSize' | 'none' {
        let error: 'type' | 'size' | 'none' = 'none';
        for (const file of Array.from(files)) {
            if (!this.allowedTypes.includes(file.type)) {
                error = 'type';
                break;
            }
            if (file.size > this.maxSizeSingle) {
                error = 'size';
                break;
            }
        }
        return error;
    }

    private showFileError(error: 'type' | 'size' | 'totalSize' | 'none' = 'none') {
        if (error === 'type') {
            this.errorService.showError('This file format is not allowed!', 'Allowed files: JPEG, PNG and WebP');
        } else if (error == 'size') {
            this.errorService.showError('One or more files are too large!', 'File size must not exceed 10 MB');
        } else if (error == 'totalSize') {
            this.errorService.showError(
                'Total attachement is too large!',
                'Total size after compression must not exceed 1 MB'
            );
        }
    }
}
