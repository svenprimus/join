import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { IcContact } from '../elements/ic-contact/ic-contact';
import { TrackableNavigate } from '../../services/trackable-navigate';
import { Menu, MenuItem, MenuContent, MenuTrigger } from '@angular/aria/menu';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { Authentication } from '../../services/authentication';
import { ContentSummary } from '../content-summary/content-summary';
import { IUser } from '../../interfaces/iuser';

@Component({
    imports: [IcContact, Menu, MenuItem, MenuContent, CdkConnectedOverlay, CdkOverlayOrigin, MenuTrigger],
    selector: 'app-header',
    styleUrl: './header.scss',
    templateUrl: './header.html',
    providers: [ContentSummary],
})
export class Header {
    private readonly showMenu = signal<boolean>(false);
    private readonly overlayListen = signal<boolean>(false);
    private readonly navigateService = inject(TrackableNavigate);
    private readonly authService = inject(Authentication);
    readonly summary = inject(ContentSummary);

    readonly headerMenu = viewChild<Menu<string>>('headerMenu');
    readonly userName = computed<string>(() => {
        const currentName = this.authService.currentUser()?.name ?? 'Guest';
        return this.authService.isSignedIn() ? currentName : 'XX';
    });

    readonly userId = computed<number | null>(() => {
        const current = this.authService.currentUser()?.id ?? null;
        return this.authService.isSignedIn() ? current : null;
    });

    /**
     * Show or hide the dropdown menu from user icon.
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
     * Hide dropdown menu.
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
     * Hide menu and go to given path by navigation service.
     * @param path {string} - path to go to
     */
    goToPage(path: string) {
        this.hideMenu();
        this.navigateService.goTo(path);
    }
}
