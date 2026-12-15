import { Service } from '@angular/core';

@Service()
export class CompressService {
    /**
     * Compresses an image to the requested maximum dimensions and JPEG quality.
     * @param file - Image file or blob to read and compress.
     * @param maxWidth - Maximum width of the resulting image.
     * @param maxHeight - Maximum height of the resulting image.
     * @param quality - JPEG compression quality between 0 and 1.
     * @returns A promise resolving with the compressed image as a Blob.
     * @rejects Resolves with an error message if reading or image processing fails.
     */
    compressImage(file: Blob, maxWidth = 800, maxHeight = 800, quality = 0.8): Promise<Blob> {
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

    /**
     * Take canvas and return it as Blob in webp
     * @param canvas - HTMLCanvasElement
     * @param quality - JPEG compression quality between 0 and 1.
     * @param resolve - Promise resolve callback.
     * @param reject - Promise reject callback.
     */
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
}
