import { Component, inject, input } from '@angular/core';
import { ErrorService } from '../../../services/error-service';
import { ContactService } from '../../../services/contact-service';
import { CompressService } from '../../../services/compress-service';
import { User } from '../../models/user';
import { ContactDialog } from '../../../services/contact-dialog';
import { IUser } from '../../../interfaces/iuser';

@Component({
    imports: [],
    selector: 'app-profile-picture-edit',
    styleUrl: './profile-picture-edit.scss',
    templateUrl: './profile-picture-edit.html',
})
export class ProfilePictureEdit {
    overlay = input<boolean>(false);
    user = input.required<IUser | null>();
    showToast = input<boolean>(true);
    private readonly errorService = inject(ErrorService);
    private readonly dbService = inject(ContactService);
    private readonly dialogService = inject(ContactDialog);
    private readonly compressService = inject(CompressService);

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
     * Check validity of file and set the new profile picture
     * @param files FileList from input
     */
    private async processFiles(files: FileList): Promise<void> {
        if (this.user()) {
            let error: 'type' | 'size' | 'none' = this.checkFileErrors(files);
            if (error === 'none') {
                for (const file of Array.from(files)) {
                    const blob = await this.compressService.compressImageToWebPBlob(file, 100, 100, 1);
                    this.dbService.editPicture(new User(this.user()), blob, this.showToast());
                }
            }
            this.showFileError(error);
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
            if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
                error = 'type';
                break;
            }
            if (file.size > 0.5 * 1024 * 1024) {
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
    private showFileError(error: 'type' | 'size' | 'none' = 'none') {
        if (error === 'type') {
            this.errorService.showError('This file format is not allowed!', 'Allowed files: JPEG, PNG and WebP');
        } else if (error == 'size') {
            this.errorService.showError('File is too large!', 'File size must not exceed 500 kB');
        }
    }
}
