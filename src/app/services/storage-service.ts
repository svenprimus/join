import { inject, Service } from '@angular/core';
import { SupabaseService } from './supabase';
import { IImageAttachment } from '../interfaces/iattachement';
import { CompressService } from './compress-service';
import { ErrorService } from './error-service';

@Service()
export class StorageService {
    supabase = inject(SupabaseService).supabase;
    errorService = inject(ErrorService);
    compressService = inject(CompressService);

    async uploadFiles(taskId: number, files: IImageAttachment[]): Promise<void> {
        try {
            await Promise.all(files.map((file) => this.uploadFile(taskId, file)));
        } catch (error) {
            this.errorService.showError('Upload failed', 'Attachments may be missing in task');
        }
    }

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
    async deleteAttachments(taskId: number): Promise<void> {
        await Promise.all([this.deleteFolder(`blob/${taskId}`), this.deleteFolder(`thmb/${taskId}`)]);
    }

    /**
     * Recursivly check folders and subfolders under given path to delete all files within
     * @param folderPath folder to delete
     */
    async deleteFolder(folderPath: string): Promise<void> {
        const { data, error } = await this.supabase.storage.from('task-attachments').list(folderPath);
        if (!data || data.length === 0) return;

        const files: string[] = [];
        for (const item of data) {
            const path = `${folderPath}/${item.name}`;
            if (item.id === null) {
                await this.deleteFolder(path);
            } else {
                files.push(path);
            }
        }

        if (files.length > 0) {
            await this.delete(files);
        }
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
    async delete(paths: string[]): Promise<void> {
        const { data, error } = await this.supabase.storage.from('task-attachments').remove(paths);
    }

    async download(path: string): Promise<Blob | null> {
        const { data, error } = await this.supabase.storage.from('task-attachments').download(path);
        if (error || !data) {
            return null;
        }
        return data;
    }

    // seperate meta data and images
    // async loadTaskImages(attachments: IImageMetadata[]): Promise<IImageAttachment[]> {
    //     return Promise.all(
    //         attachments.map(async (attachment) => {
    //             const { data, error } = await supabase.storage
    //                 .from('task-attachments')
    //                 .download(attachment.storagePath);

    //             if (error || !data) {
    //                 throw error;
    //             }

    //             return {
    //                 ...attachment,
    //                 blob: data,
    //                 previewUrl: URL.createObjectURL(data),
    //             };
    //         })
    //     );
    // }
}
