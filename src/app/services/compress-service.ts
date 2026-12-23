import { Service } from '@angular/core';

@Service()
export class CompressService {
    /**
     * Compresses an image to the requested maximum dimensions
     * @param file - Image file or blob to read and compress.
     * @param maxWidth - Maximum width of the resulting image.
     * @param maxHeight - Maximum height of the resulting image.
     * @param quality - Compression quality between 0 and 1.
     * @returns A promise resolving with the compressed image as a typed Base64 data URL.
     * @rejects Resolves with an error message if reading or image processing fails.
     */
    async compressImageToBase64(file: Blob, maxWidth = 800, maxHeight = 800, quality = 0.8): Promise<string> {
        const blob = await this.compressImageToBlob(file, maxWidth, maxHeight, quality);
        return this.blobToBase64(blob);
    }

    /**
     * Compresses an image and returns the result as a Blob for upload/storage APIs.
     * @param file - Image file or blob to read and compress.
     * @param maxWidth - Maximum width of the resulting image.
     * @param maxHeight - Maximum height of the resulting image.
     * @param quality - Compression quality between 0 and 1.
     */
    compressImageToBlob(file: Blob, maxWidth = 800, maxHeight = 800, quality = 0.8): Promise<Blob> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) => this.loadImage(event, file.type, maxWidth, maxHeight, quality, resolve, reject);
            reader.onerror = () => reject('Error on reading image.');
            reader.readAsDataURL(file);
        });
    }

    /**
     * Compresses an image and returns the result as a Blob for upload/storage APIs.
     * @param file - Image file or blob to read and compress.
     * @param maxWidth - Maximum width of the resulting image.
     * @param maxHeight - Maximum height of the resulting image.
     * @param quality - Compression quality between 0 and 1.
     */
    compressImageToWebPBlob(file: Blob, maxWidth = 800, maxHeight = 800, quality = 0.8): Promise<Blob> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (event) =>
                this.loadImage(event, 'image/webp', maxWidth, maxHeight, quality, resolve, reject);
            reader.onerror = () => reject('Error on reading image.');
            reader.readAsDataURL(file);
        });
    }

    /**
     * Converts a Blob to base64 image
     * @param file Blob image
     * @returns base64 string representation
     */
    blobToBase64(file: Blob): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                if (typeof reader.result !== 'string') {
                    reject(new Error('Error on reading compressed image.'));
                    return;
                }
                resolve(reader.result);
            };
            reader.onerror = () => reject(new Error('Error on reading compressed image.'));
            reader.readAsDataURL(file);
        });
    }

    /**
     * Loads a data URL into an image element and starts compression.
     * @param event - FileReader progress event containing the image data URL.
     * @param type - MIME type
     * @param maxWidth - Maximum width of the resulting image.
     * @param maxHeight - Maximum height of the resulting image.
     * @param quality - Compression quality between 0 and 1.
     * @param resolve - Promise resolve callback.
     * @param reject - Promise reject callback.
     */
    private loadImage(
        event: ProgressEvent<FileReader>,
        type: string,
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
        img.onload = () => this.compressLoadedImage(img, type, maxWidth, maxHeight, quality, resolve, reject);
        img.onerror = () => reject('Error on loading image.');
        img.src = source;
    }

    /**
     * Draws a loaded image to a canvas and returns it as Blob.
     * @param img - Loaded image element to compress.
     * @param type - MIME type
     * @param maxWidth - Maximum width of the resulting image.
     * @param maxHeight - Maximum height of the resulting image.
     * @param quality - Compression quality between 0 and 1.
     * @param resolve - Promise resolve callback.
     * @param reject - Promise reject callback.
     */
    private compressLoadedImage(
        img: HTMLImageElement,
        type: string,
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
        this.toBlob(canvas, type, quality, resolve, reject);
    }

    /**
     * Converts the canvas to a Blob, requesting the input image format.
     * @param canvas - HTMLCanvasElement
     * @param type - MIME type
     * @param quality - Compression quality between 0 and 1.
     * @param resolve - Promise resolve callback.
     * @param reject - Promise reject callback.
     */
    private toBlob(
        canvas: HTMLCanvasElement,
        type: string,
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
            type,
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

    /**
     * Get the actual byte size from a string, e.g. due base64 representation.
     * @param value
     * @returns size in byte
     */
    getByteSize(value: string): number {
        return new TextEncoder().encode(value).length;
    }
}
