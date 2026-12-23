import { Component, inject, input, model, signal } from '@angular/core';
import { ErrorService } from '../../../services/error-service';
import { IImageAttachment } from '../../../interfaces/iattachement';
import { IdGenerator } from '../../../services/id-generator';
import { CompressService } from '../../../services/compress-service';
import { ViewerService } from '../../../services/viewer-service';

@Component({
    imports: [],
    selector: 'app-filepicker',
    styleUrl: './filepicker.scss',
    templateUrl: './filepicker.html',
})
export class Filepicker {
    readonly useIdBaseFromExisting = input<boolean>(false);

    private readonly errorService = inject(ErrorService);
    private readonly compressService = inject(CompressService);
    private readonly idService = inject(IdGenerator);
    private readonly viewerService = inject(ViewerService);
    private readonly isDragover = signal<'idle' | 'valid' | 'invalid'>('idle');
    private readonly allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    private readonly maxSizeTotal = 1 * 1024 * 1024;
    private readonly maxSizeSingle = 10 * 1024 * 1024;
    readonly hoverable: boolean = window.matchMedia('(hover: hover)').matches;

    readonly images = model<IImageAttachment[]>([]);

    /**
     * Process all given files, which includes:
     * - check if every single file is valid (single size and type)
     * - compress each file to max 800px * 800px
     * - check total attachement size to not exceed maxSizeTotal
     * - update images signal
     * - eventually show error message
     * @param files FileList of filepicker or dropzone
     */
    private async processFiles(files: FileList): Promise<void> {
        let error: 'type' | 'size' | 'totalSize' | 'none' = this.checkFileErrors(files);
        let totalSize = this.images().reduce((sum, image) => sum + image.size, 0);
        if (error === 'none') {
            for (const file of Array.from(files)) {
                const { blob, bSize } = await this.getCompressBlobAndSize(file);
                if (totalSize + bSize > this.maxSizeTotal) {
                    error = 'totalSize';
                    totalSize += bSize;
                    break;
                }
                totalSize += bSize;
                this.updateImages(blob, file.name);
            }
        }
        this.showFileError(error, totalSize);
    }

    /**
     * From given file, return a compressed blob with related Base64 size, that would be needed for backend.
     * @param file File
     * @returns Promise<{blob: Blob; bSize: number;}>
     */
    private async getCompressBlobAndSize(file: File): Promise<{
        blob: Blob;
        bSize: number;
    }> {
        const blob = await this.compressService.compressImageToBlob(file, 800, 800, 0.7);
        const bSize = await this.compressService
            .blobToBase64(blob)
            .then((base64) => this.compressService.getByteSize(base64));

        return { blob, bSize };
    }

    /**
     * Update the images array with blob and preview objects.
     * @param blob Blob of image
     * @param name Filename
     */
    updateImages(blob: Blob, name: string): void {
        const previewUrl = URL.createObjectURL(blob);
        const extensions: Record<string, string> = {
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/webp': 'webp',
        };
        const extension = extensions[blob.type];
        this.images.update((current) => [
            ...current,
            {
                id: this.useIdBaseFromExisting() ? this.idService.getNextFrom(this.images()) : this.idService.get(),
                name: `${name.replace(/\.[^.]+$/, '')}.${extension}`,
                blob,
                previewUrl,
                size: blob.size,
                type: blob.type,
            },
        ]);
    }

    /**
     * Handler for hovering over drag zone, checking is data file type inside DragEvent is valid for attachements,
     * eventually setting invalid flag for UI to display warning
     * @param event DragEvent
     */
    onDragOver(event: DragEvent) {
        event.preventDefault();
        event.stopPropagation();
        const items = Array.from(event.dataTransfer?.items ?? []);
        const allValid = items.every((item) => item.kind === 'file' && this.allowedTypes.includes(item.type));

        this.isDragover.set(allValid ? 'valid' : 'invalid');
    }

    /**
     * Handler for leaving drag zone, resetting idle state of drag zone (hide warnings).
     * This will check if the zone is actually the top zone, and not a child within.
     * @param event DragEvent
     * @returns void
     */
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

    /**
     * Event for dropping attachment into drop zone. Take files and process them.
     * @param event
     */
    onDrop(event: DragEvent) {
        event.preventDefault();
        event.stopPropagation();
        this.isDragover.set('idle');

        const files = event.dataTransfer?.files;
        if (files) {
            this.processFiles(files);
        }
    }

    /**
     * Event for picking file via filepicker. Take files and process them.
     * @param event
     */
    onFilesSelected(event: Event) {
        const input = event.target as HTMLInputElement;
        if (input.files) {
            this.processFiles(input.files);
        }
    }

    /**
     * Check validity of all files for their type and their single size.
     * @param files FileList
     * @returns 'type' | 'size' | 'totalSize' | 'none'
     */
    private checkFileErrors(files: FileList): 'type' | 'size' | 'none' {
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

    /**
     * By given error, trigger an error toast message with appropriate message.
     * @param error 'type' | 'size' | 'totalSize' | 'none'
     */
    private showFileError(error: 'type' | 'size' | 'totalSize' | 'none' = 'none', currentSize: number | undefined) {
        if (error === 'type') {
            this.errorService.showError('This file format is not allowed!', 'Allowed files: JPEG, PNG and WebP');
        } else if (error == 'size') {
            this.errorService.showError('One or more files are too large!', 'File size must not exceed 10 MB');
        } else if (error == 'totalSize') {
            this.errorService.showError(
                'Total attachement is too large!',
                `Total size after processing must not exceed 1 MB (currently ${this.viewerService.getSizeString(currentSize)})`
            );
        }
    }
}
