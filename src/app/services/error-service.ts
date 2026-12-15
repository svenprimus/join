import { Service, signal } from '@angular/core';

@Service()
export class ErrorService {
    readonly isVisible = signal<boolean>(false);
    private readonly message = signal<string>('');
    private readonly submsg = signal<string>('');

    /**
     * Show toast display.
     */
    show() {
        this.isVisible.set(true);
    }

    /**
     * Hide toast display.
     */
    hide() {
        this.isVisible.set(false);
    }

    /**
     * Actually show error toast with animation.
     * @param message {string} - message of the error
     * @param submsg {string} - sub message of the error
     */
    showError(message: string, submsg: string) {
        this.message.set(message);
        this.submsg.set(submsg);
        this.show();
    }
}
