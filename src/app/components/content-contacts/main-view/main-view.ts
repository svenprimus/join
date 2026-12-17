import { Component, computed, inject, input, signal, output } from '@angular/core';
import { ContactService } from '../../../services/contact-service';
import { IcContact } from '../../elements/ic-contact/ic-contact';
import { TitleCasePipe } from '@angular/common';
import { ContactDialog } from '../../../services/contact-dialog';
import { ButtonBack } from '../../elements/button-back/button-back';
import { PopupConfirm } from '../../elements/popup-confirm/popup-confirm';
import { Menu, MenuItem } from '@angular/aria/menu';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { Authentication } from '../../../services/authentication';
import { CompressService } from '../../../services/compress-service';
import { ErrorService } from '../../../services/error-service';
import { StorageService } from '../../../services/storage-service';
import { User } from '../../models/user';

@Component({
    imports: [
        IcContact,
        TitleCasePipe,
        ButtonBack,
        PopupConfirm,
        Menu,
        MenuItem,
        CdkConnectedOverlay,
        CdkOverlayOrigin,
    ],
    selector: 'app-main-view',
    styleUrl: './main-view.scss',
    templateUrl: './main-view.html',
})
export class MainView {
    readonly incomingSelectedViewStatus = input<boolean | null>();
    readonly hideMainViewSignal = output<boolean>();
    private readonly authService = inject(Authentication);
    private readonly showMenu = signal<boolean>(false);
    private readonly dbService = inject(ContactService);
    readonly dialogService = inject(ContactDialog);
    readonly compressService = inject(CompressService);
    readonly errorService = inject(ErrorService);
    readonly showConfirm = signal<boolean>(false);
    private readonly overlayListen = signal<boolean>(false);

    /**
     * Returns the currently selected user.
     * Searches the contact list using the selected user ID.
     * Returns null if no matching user is found.
     */
    selectedUser = computed(() => {
        return this.dbService.users().find((u) => u.id === this.dbService.selectedUserID()) ?? null;
    });

    /**
     * Emits an event to hide the main user view.
     */
    hideMainView = () => {
        this.hideMainViewSignal.emit(true);
    };

    /**
     * Toggles the visibility of the context menu.
     * Enables the overlay when opening and disables it after a short delay when closing.
     */
    toggleMenu() {
        if (false === this.showMenu()) {
            this.overlayListen.set(true);
            this.showMenu.set(true);
        } else {
            this.showMenu.set(false);
            setTimeout(() => {
                this.overlayListen.set(false);
            }, 100);
        }
    }

    /**
     * Closes the context menu if it is currently open.
     * Disables the overlay after a short delay.
     */
    hideMenu() {
        if (this.showMenu()) {
            this.showMenu.set(false);

            setTimeout(() => {
                this.overlayListen.set(false);
            }, 100);
        }
    }

    /**
     * Deletes the currently selected user from the application database
     * and removes the corresponding authentication user.
     */
    deleteUser() {
        this.dbService.deleteApiUser(this.dbService.selectedUserID());
        this.dbService.deleteAuthUser(this.dbService.selectedUserID()).then((isSigned) => {
            if (isSigned) {
                this.authService.signOut();
            }
        });
    }

    /**
     * Determines whether the user is currently logged in and their self, or not registered.
     * Deletion is disabled if no authentication UID is available
     * for the selected user or if the selected user is the currently logged-in user.
     */
    isMeOrUnregistered = computed(() => {
        const selected = this.selectedUser();
        const current = this.authService.currentUser();
        if (!selected?.uid) {
            return true;
        }
        return selected.uid === current?.uid;
    });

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
        const user = this.selectedUser();
        if (user) {
            let error: 'type' | 'size' | 'none' = this.checkFileErrors(files);
            if (error === 'none') {
                for (const file of Array.from(files)) {
                    const blob = await this.compressService.compressImage(file, 100, 100, 1);
                    this.dbService.editPicture(new User(user), blob, true);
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
