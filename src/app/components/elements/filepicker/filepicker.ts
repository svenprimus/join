import { Component, inject, model, signal } from '@angular/core';
import { ErrorService } from '../../../services/error-service';
import { IImageAttachment } from '../../../interfaces/iattachement';
import { IdGenerator } from '../../../services/id-generator';

@Component({
    imports: [],
    selector: 'app-filepicker',
    styleUrl: './filepicker.scss',
    templateUrl: './filepicker.html',
})
export class Filepicker {
    errorService = inject(ErrorService);
    idService = inject(IdGenerator);
    isDragover = signal<'idle' | 'valid' | 'invalid'>('idle');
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
                const blob = await this.compressImage(file, 800, 800, 0.7);
                console.log(totalSize);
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
                id: this.idService.get(),
                name: `${name.split('.').slice(0, -1).join('.')}.webp`,
                blob,
                previewUrl,
                size: blob.size,
                type: blob.type,
            },
        ]);
    }

    // #region process file
    /**
     * Compresses an image to the requested maximum dimensions and JPEG quality.
     * @param file - Image file to read and compress.
     * @param maxWidth - Maximum width of the resulting image.
     * @param maxHeight - Maximum height of the resulting image.
     * @param quality - JPEG compression quality between 0 and 1.
     * @returns A promise resolving with the compressed image as a Blob.
     * @rejects Resolves with an error message if reading or image processing fails.
     */
    compressImage(file: File, maxWidth = 800, maxHeight = 800, quality = 0.8): Promise<Blob> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => this.loadImage(event, maxWidth, maxHeight, quality, resolve, reject);
            reader.onerror = () => reject('Error on reading image.');
            reader.readAsDataURL(file);
        });
    }

    /**
     * Loads a data URL into an image element and starts compression.
     * @param event - FileReader progress event containing the image data URL.
     * @param maxWidth - Maximum width of the resulting image.
     * @param maxHeight - Maximum height of the resulting image.
     * @param quality - JPEG compression quality between 0 and 1.
     * @param resolve - Promise resolve callback.
     * @param reject - Promise reject callback.
     */
    private loadImage(
        event: ProgressEvent<FileReader>,
        maxWidth: number,
        maxHeight: number,
        quality: number,
        resolve: (value: Blob) => void,
        reject: (reason?: unknown) => void
    ): void {
        const source = event.target?.result;
        if (typeof source !== 'string') {
            reject('Error on reading image.');
            return;
        }

        const img = new Image();
        img.onload = () => this.compressLoadedImage(img, maxWidth, maxHeight, quality, resolve, reject);
        img.onerror = () => reject('Error on loading image.');
        img.src = source;
    }

    /**
     * Draws a loaded image to a canvas and returns it as a WebP Blob.
     * @param img - Loaded image element to compress.
     * @param maxWidth - Maximum width of the resulting image.
     * @param maxHeight - Maximum height of the resulting image.
     * @param quality - JPEG compression quality between 0 and 1.
     * @param resolve - Promise resolve callback.
     * @param reject - Promise reject callback.
     */
    private compressLoadedImage(
        img: HTMLImageElement,
        maxWidth: number,
        maxHeight: number,
        quality: number,
        resolve: (value: Blob) => void,
        reject: (reason?: unknown) => void
    ): void {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            reject('Error on creating canvas context.');
            return;
        }

        const dimensions = this.getImageDimensions(img, maxWidth, maxHeight);
        canvas.width = dimensions.width;
        canvas.height = dimensions.height;
        ctx.drawImage(img, 0, 0, dimensions.width, dimensions.height);
        this.toBlob(canvas, quality, resolve, reject);
    }

    private toBlob(
        canvas: HTMLCanvasElement,
        quality: number,
        resolve: (value: Blob) => void,
        reject: (reason?: unknown) => void
    ): void {
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject('Error on compressing image.');
                    return;
                }
                resolve(blob);
            },
            'image/webp',
            quality
        );
    }

    /**
     * Calculates image dimensions while preserving the original aspect ratio.
     * @param img - Image whose dimensions should be constrained.
     * @param maxWidth - Maximum allowed width.
     * @param maxHeight - Maximum allowed height.
     * @returns The resized width and height.
     */
    private getImageDimensions(
        img: HTMLImageElement,
        maxWidth: number,
        maxHeight: number
    ): { width: number; height: number } {
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
            if (width > height) {
                height = (height * maxWidth) / width;
                width = maxWidth;
            } else {
                width = (width * maxHeight) / height;
                height = maxHeight;
            }
        }

        return { width, height };
    }
    // #endregion process file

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
