import { inject, Service, signal } from '@angular/core';
import { SupabaseService } from './supabase';
import { IImageAttachment, IImageMetadata } from '../interfaces/iattachement';
import { CompressService } from './compress-service';
import { ErrorService } from './error-service';
import { Signedin } from './signedin';

@Service()
export class StorageService {
    private readonly supabase = inject(SupabaseService).supabase;
    private readonly errorService = inject(ErrorService);
    private readonly compressService = inject(CompressService);
    private readonly signedInService = inject(Signedin);
    readonly thumbnails = signal<IImageAttachment[]>([]);

    private readonly storageTasks = 'task-attachments';
    private readonly storageProfiles = 'profile';

    /**
     * Recursivly check folders and subfolders under given path to delete all files within
     * @param storage storage name
     * @param folderPath folder to delete
     */
    async deleteFolder(storage: string, folderPath: string): Promise<{ error: Error | null }> {
        const { data, error } = await this.supabase.storage.from('task-attachments').list(folderPath);
        if (error) return { error };
        if (!data || data.length === 0) return { error: null };

        const files: string[] = [];
        for (const item of data) {
            const path = `${folderPath}/${item.name}`;
            if (item.id === null) {
                const result = await this.deleteFolder(storage, path);
                if (result.error) return result;
            } else {
                files.push(path);
            }
        }

        if (files.length > 0) {
            return this.delete(storage, files);
        }
        return { error: null };
    }

    /**
     * Upload given Blob to desired path in storage.
     * We must control cache, otherwise pictures will not update unless reload.
     * @param storage supabase storage name
     * @param blob blob file
     * @param paths paths to delete
     */
    async upload(storage: string, blob: Blob, path: string): Promise<void> {
        const { error } = await this.supabase.storage
            .from(storage)
            .upload(path, blob, { upsert: true, cacheControl: '0' });
        if (error) {
            throw error;
        }
    }

    /**
     * Calls supabase delete API
     * @param storage supabase storage name
     * @param paths paths to delete
     */
    async delete(storage: string, paths: string[]): Promise<{ error: Error | null }> {
        const { error } = await this.supabase.storage.from(storage).remove(paths);
        return { error };
    }

    /**
     * Download a file from given path of storage
     * We must control cache, otherwise pictures will not update unless reload.
     * @param storage supabase storage name
     * @param paths paths to delete
     * @returns
     */
    async download(storage: string, path: string): Promise<Blob | null> {
        if (!this.signedInService.signedIn) {
            return null;
        }
        const { data, error } = await this.supabase.storage.from(storage).download(path, {
            cacheNonce: crypto.randomUUID(),
        });

        if (error || !data) {
            return null;
        }
        return data;
    }

    // #region Attachments
    /**
     * Upload all given files, in storage at given task ID
     * @param taskId {number} Task ID of attachments
     * @param files {IImageAttachment[]} files to upload
     */
    async uploadAttachments(taskId: number, files: IImageAttachment[]): Promise<void> {
        try {
            await Promise.all(files.map((file) => this.uploadAttachment(taskId, file)));
        } catch (error) {
            this.errorService.showError('Upload failed', 'Attachments may be missing in task');
        }
    }

    /**
     * Upload a given file to storage 1) as it is at '/blob/' and 2) compressed WebP-Blob thumbnail at '/thmb/'
     * @param taskId
     * @param file
     */
    async uploadAttachment(taskId: number, file: IImageAttachment): Promise<void> {
        try {
            const blobPath = `blob/${taskId}/${file.id}/${file.name}`;
            const thumbfile = await this.compressService.compressImage(file.blob, 150, 150, 0.7);
            await Promise.all([
                this.upload(this.storageTasks, file.blob, blobPath),
                this.upload(this.storageTasks, thumbfile, `thmb/${taskId}/${file.id}/${file.name}`),
            ]);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to upload attachment "${file.name}": ${message}`);
        }
    }

    /**
     *  Bring target array to the backend, without deleting depricated files, and preserving existing files.
     *  Note: we want to preserve files when possible, as the new array may have lower quality thumbnails
     *  1) Get FileList from server, only consider attachment ID within task id here
     *  2) delete all (old) files from FileList that are not in files[]
     *  3) uploae all (new) files from files[] that are not in FileList
     * @param taskId number - id of task with attachments
     * @param files IImageAttachment[] - target state of attachments
     */
    async syncAttachments(taskId: number, files: IImageAttachment[]): Promise<void> {
        try {
            const { data, error } = await this.supabase.storage.from('task-attachments').list(`blob/${taskId}`);

            if (!data || error) throw error;
            const oldFiles: number[] = data
                .filter((item) => !files.some((file) => item.name === String(file.id)))
                .map((item) => Number(item.name));
            const newFiles = files.filter((file) => !data.some((item) => item.name === String(file.id)));
            await Promise.all(oldFiles.map((id) => this.deleteAttachment(taskId, id)));
            await Promise.all(newFiles.map((file) => this.uploadAttachment(taskId, file)));
        } catch (error) {
            this.errorService.showError('Upload failed', 'Attachments may be missing in task');
        }
    }

    /**
     * Delete ALL attachments of given task
     * @param taskId uuid of task
     */
    async deleteAttachments(taskId: number): Promise<{ error: Error | null }> {
        const results = await Promise.all([
            this.deleteFolder(this.storageTasks, `blob/${taskId}`),
            this.deleteFolder(this.storageTasks, `thmb/${taskId}`),
        ]);
        return results.find(({ error }) => error !== null) ?? { error: null };
    }

    /**
     * Delete ALL attachments of given task
     * @param taskId uuid of task
     */
    async deleteAttachment(taskId: number, attachmentId: number): Promise<{ error: Error | null }> {
        const results = await Promise.all([
            this.deleteFolder(this.storageTasks, `blob/${taskId}/${attachmentId}`),
            this.deleteFolder(this.storageTasks, `thmb/${taskId}/${attachmentId}`),
        ]);
        return results.find(({ error }) => error !== null) ?? { error: null };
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
                const data = await this.download(
                    this.storageTasks,
                    `thmb/${taskId}/${attachment.id}/${attachment.name}`
                );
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
        const data = await this.download(this.storageTasks, `blob/${taskId}/${thumbnail.id}/${thumbnail.name}`);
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
    // #endregion Attachments

    /**
     * Upload a given profile picture to storage
     * @param userId user ID from backend
     * @param blob Blob of image
     */
    async uploadProfile(userId: number, blob: Blob): Promise<string> {
        try {
            await this.upload(this.storageProfiles, blob, `${userId}.webp`);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to upload attachment "${message}`);
        }
        return `${userId}.webp`;
    }

    /**
     * Delete picture related to that user id
     * @param userId 
     * @returns 
     */
    async deleteProfile(userId: number) {
        const files: string[] = [];
        files.push(`${userId}.webp`);
        return this.delete(this.storageProfiles, files);
    }

    /**
     * Download profile picture from storage.
     * @param userId user id to download picture from
     * @returns Blob | null - null on failure
     */
    async getProfile(userId: number): Promise<Blob | null> {
        const data = await this.download(this.storageProfiles, `${userId}.webp`);
        if (!data) return null;
        return data;
    }
}
