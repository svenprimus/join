import { Component, input } from '@angular/core';
import { Spinner } from '../spinner/spinner';

enum BtnType {
    Dark = 'dark',
    Light = 'light',
    CreateTask = 'createTask',
    AddTask = 'addTask',
    AddContact = 'addContact',
    Cancel = 'cancel',
}

@Component({
    imports: [Spinner],
    selector: 'app-button-primary',
    styleUrl: './button-primary.scss',
    templateUrl: './button-primary.html',
})
export class ButtonPrimary {
    readonly widthStr = input<string>('auto');
    readonly small = input<boolean>(false);
    readonly typeStr = input<string>(BtnType.Dark);
    readonly isDisabled = input<boolean>(false);
    readonly buttonType = input<'button' | 'submit'>('button');
    readonly spin = input<boolean>(false);

    btnSrc = new Map<string, string>([
        ['dark', ''],
        ['light', ''],
        ['createTask', './assets/icons/check.svg'],
        ['addTask', './assets/icons/add-task-plus.svg'],
        ['addTaskSmall', './assets/icons/plus-btn-default.svg'],
        ['addContact', './assets/icons/add-contact.svg'],
        ['cancel', './assets/icons/close.svg'],
    ]);
}
