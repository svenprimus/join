import { Component, inject } from '@angular/core';
import { ErrorService } from '../../../services/error-service';

@Component({
    imports: [],
    selector: 'app-error-toast',
    styleUrl: './error-toast.scss',
    templateUrl: './error-toast.html',
})
export class ErrorToast {
    errorService = inject(ErrorService);
}
