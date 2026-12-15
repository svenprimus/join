import { inject, Service, signal } from '@angular/core';
import { SupabaseService } from './supabase';
import { IImageAttachment, IImageMetadata } from '../interfaces/iattachement';
import { CompressService } from './compress-service';
import { ErrorService } from './error-service';

@Service()
export class StorageService {
    private readonly supabase = inject(SupabaseService).supabase;
    private readonly errorService = inject(ErrorService);
    private readonly compressService = inject(CompressService);
    readonly thumbnails = signal<IImageAttachment[]>([]);

    /**
     * Upload all given files, in storage at given task ID
     * @param taskId {number} Task ID of attachments
     * @param files {IImageAttachment[]} files to upload
     */
    async uploadFiles(taskId: number, files: IImageAttachment[]): Promise<void> {
        try {
            await Promise.all(files.map((file) => this.uploadFile(taskId, file)));
        } catch (error) {
            this.errorService.showError('Upload failed', 'Attachments may be missing in task');
        }
    }

    /**
     * Upload a given file to storage 1) as it is at '/blob/' and 2) compressed WebP-Blob thumbnail at '/thmb/'
     * @param taskId
     * @param file
     */
    async uploadFile(taskId: number, file: IImageAttachment): Promise<void> {
        try {
            const thumbfile = await this.compressService.compressImage(file.blob, 150, 150, 0.7);
            await Promise.all([
                this.upload(file.blob, `blob/${taskId}/${file.id}/${file.name}`),
                this.upload(thumbfile, `thmb/${taskId}/${file.id}/${file.name}`),
            ]);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to upload attachment "${file.name}": ${message}`);
        }
    }

    /**
     * Upload given Blob to desired path in storage.
     * @param blob
     * @param path
     */
    async upload(blob: Blob, path: string): Promise<void> {
        const { error } = await this.supabase.storage.from('task-attachments').upload(path, blob);
        if (error) {
            throw error;
        }
    }

    /**
     * Delete ALL attachments of given task
     * @param taskId uuid of task
     */
    async deleteAttachments(taskId: number): Promise<{ error: Error | null }> {
        const results = await Promise.all([this.deleteFolder(`blob/${taskId}`), this.deleteFolder(`thmb/${taskId}`)]);
        return results.find(({ error }) => error !== null) ?? { error: null };
    }

    /**
     * Recursivly check folders and subfolders under given path to delete all files within
     * @param folderPath folder to delete
     */
    async deleteFolder(folderPath: string): Promise<{ error: Error | null }> {
        const { data, error } = await this.supabase.storage.from('task-attachments').list(folderPath);
        if (error) return { error };
        if (!data || data.length === 0) return { error: null };

        const files: string[] = [];
        for (const item of data) {
            const path = `${folderPath}/${item.name}`;
            if (item.id === null) {
                const result = await this.deleteFolder(path);
                if (result.error) return result;
            } else {
                files.push(path);
            }
        }

        if (files.length > 0) {
            return this.delete(files);
        }
        return { error: null };
    }

    /**
     * Delete only given files from task
     * @param taskId uuid of task
     * @param files all files to be deleted
     */
    async deleteFiles(taskId: number, files: IImageAttachment[]): Promise<void> {
        await Promise.all(files.map((file) => this.deleteFile(taskId, file)));
    }

    /**
     * Delete only given file from task
     * @param taskId uuid of task
     * @param file file to be deleted
     */
    async deleteFile(taskId: number, file: IImageAttachment): Promise<void> {
        await this.delete([`blob/${taskId}/${file.id}/${file.name}`, `thmb/${taskId}/${file.id}/${file.name}`]);
    }

    /**
     * Calls supabase delete API
     * @param paths paths to delete
     */
    async delete(paths: string[]): Promise<{ error: Error | null }> {
        const { error } = await this.supabase.storage.from('task-attachments').remove(paths);
        return { error };
    }

    /**
     * Download a file from given path of storage
     * @param path
     * @returns
     */
    async download(path: string): Promise<Blob | null> {
        const { data, error } = await this.supabase.storage.from('task-attachments').download(path);
        if (error || !data) {
            return null;
        }
        return data;
    }

    /**
     * Download all thumbnails (compressed preview-verisons) of given tasks attachments
     * @param taskId number - Task to search for
     * @param attachments IImageMetadata[] - Attachments of that task, holding the image ids and names for path
     * @returns Promise<IImageAttachment[] - Array of thumbnail filled images, including valid previewURL
     */
    async loadThumbnails(taskId: number, attachments: IImageMetadata[]): Promise<IImageAttachment[]> {
        const thumbnails = await Promise.all(
            attachments.map(async (attachment): Promise<IImageAttachment | null> => {
                const data = await this.download(`thmb/${taskId}/${attachment.id}/${attachment.name}`);
                if (!data) return null;
                return {
                    ...attachment,
                    blob: data,
                    previewUrl: URL.createObjectURL(data),
                };
            })
        );
        this.thumbnails.set(thumbnails.filter((thumbnail): thumbnail is IImageAttachment => thumbnail !== null));
        return this.thumbnails();
    }

    /**
     * Fom giben attachment, download the higher quality version.
     * @param thumbnail IImageAttachment - containing the image data
     * @param taskId taskId - task to look for
     * @returns Promise<IImageAttachment | null> - full quality image, or null if failed
     */
    async getFromBlob(thumbnail: IImageAttachment, taskId: number): Promise<IImageAttachment | null> {
        const data = await this.download(`blob/${taskId}/${thumbnail.id}/${thumbnail.name}`);
        if (!data) return null;
        return {
            ...thumbnail,
            blob: data,
            previewUrl: URL.createObjectURL(data),
        };
    }

    /**
     * Clear local thumbnails and their respective object URL
     */
    clear() {
        this.thumbnails().forEach((image) => {
            URL.revokeObjectURL(image.previewUrl);
        });
        this.thumbnails.set([]);
    }

    /**
     * Create a temporary download URL for given file.
     * @param file
     */
    invokeLink(file: IImageAttachment) {
        const url = URL.createObjectURL(file.blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = file.name;
        link.click();
        URL.revokeObjectURL(url);
    }
}
