import { Service, signal } from '@angular/core';

@Service()
export class ViewerService {
    isOpen = signal<boolean>(false);
    render = signal<boolean>(false);

    open() {
        this.render.set(true);
        this.isOpen.set(true);
        console.log("open");
    }

    /**
     * Handles the closing event of the viewer-dialog
     */
    onDialogClose() {
        if (this.isOpen()) {
            this.isOpen.set(false);

            setTimeout(() => {
                this.render.set(false);
                // this.mode.set(null);
                // this.selectedUser.set(null);
                // this.selectedTask.set(null);
            }, 300);
        }
    }
}
