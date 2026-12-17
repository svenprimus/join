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
import { ProfilePictureEdit } from '../../elements/profile-picture-edit/profile-picture-edit';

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
        ProfilePictureEdit,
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
     * Determines whether the current user is currently logged in
     */
    isMe = computed(() => {
        const selected = this.selectedUser();
        const current = this.authService.currentUser();
        return selected && current ? selected.uid === current.uid : false;
    });

    /**
     * Determines whether the selected user is registered
     */
    isRegistered = computed(() => {
        const selected = this.selectedUser();
        return selected && selected.uid;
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
}
