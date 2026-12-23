import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ISubtask } from '../../../interfaces/isubtask';
import { CustomValidators } from '../../../services/custom-validators';

interface SubtaskEntry {
    subtask: ISubtask;
    control: FormControl<string>;
}

@Component({
    imports: [ReactiveFormsModule],
    selector: 'app-subtask',
    styleUrl: './subtask.scss',
    templateUrl: './subtask.html',
})
export class Subtask {
    private readonly customValidator = inject(CustomValidators);
    private subtaskEntries: SubtaskEntry[] = [];
    readonly subtaskOutput = output<ISubtask[]>();
    readonly initialSubtasks = input<ISubtask[]>([]);
    private readonly duplicateExists = signal<boolean>(false);

    private readonly subtaskEntry = new FormControl('', {
        validators: [Validators.minLength(1), this.customValidator.containsOnlyWhitespaceValidator()],
    });

    /**
     * Initializes the local subtask list with copies of the subtasks received from the parent.
     * Runs again whenever the initial subtasks input changes.
     */
    constructor() {
        effect(() => {
            this.subtaskEntries = this.initialSubtasks().map((subtask) => ({
                subtask: { ...subtask },
                control: this.createSubtaskItemEntry(subtask.title),
            }));
        });
    }

    /**
     * Resets the subtask input and clears the duplicate warning.
     */
    cancel() {
        this.subtaskEntry.reset();
        this.duplicateExists.set(false);
    }

    /**
     * Resets the input and removes all subtasks from the local list.
     * Emits an empty array to the parent component.
     */
    requestReset() {
        this.cancel();
        this.subtaskEntries = [];
        this.subtaskOutput.emit([]);
    }

    /**
     * Validates the entered subtask and checks for duplicates.
     * Saves the subtask if it is valid and either no duplicate exists
     * or the user explicitly confirms the override.
     * @param override - Whether an existing duplicate should be accepted.
     */
    confirm(override: boolean) {
        if (
            !this.subtaskEntry.value ||
            this.subtaskEntry.value == '' ||
            this.subtaskEntry.hasError('whitespace') ||
            this.subtaskEntry.hasError('minlength')
        ) {
            return;
        }
        if (this.duplicateExists()) {
            if (override) {
                this.saveSubtask();
            }
            return;
        }
        this.saveSubtask();
    }

    /**
     * Creates a new subtask with the entered title and adds it to the local list.
     * Resets the input and emits the updated list to the parent component.
     */
    saveSubtask() {
        const newSubtask: ISubtask = {
            title: this.subtaskEntry.value!,
            completed: false,
        };
        this.subtaskEntries.push({ subtask: newSubtask, control: this.createSubtaskItemEntry(newSubtask.title) });
        this.subtaskEntry.reset();
        this.subtaskOutput.emit(this.subtaskEntries.map((item) => item.subtask));
        this.duplicateExists.set(false);
    }

    /**
     * Checks whether a subtask with the given title already exists.
     * Comparison ignores leading/trailing whitespace and letter casing.
     * @param title - The title to check for duplicates.
     */
    subtaskExists(title: string | null) {
        if (!title) {
            this.duplicateExists.set(false);
            return;
        }
        const normalizedTitle = title.trim().toLowerCase();
        this.duplicateExists.set(
            this.subtaskEntries.some((item) => item.subtask.title.trim().toLowerCase() === normalizedTitle)
        );
    }

    /**
     * Switches a subtask from display mode to edit mode.
     * Enables and focuses the input field.
     * @param editCont - Container displaying the edit button.
     * @param saveCont - Container displaying the save button.
     * @param input - Input element containing the subtask title.
     */
    openEdit(editCont: HTMLElement, saveCont: HTMLElement, input: HTMLInputElement, entry: FormControl<string>) {
        editCont.classList.add('d-none');
        saveCont.classList.remove('d-none');
        entry.enable();
        input.focus();
        input.closest('li')?.classList.add('editing');
    }

    /**
     * Saves the edited subtask title and switches back to display mode.
     * Emits the updated subtask list to the parent component.
     * @param entry - Validated control containing the edited title.
     * @param editCont - Container displaying the edit button.
     * @param saveCont - Container displaying the save button.
     */
    saveEdit(entry: SubtaskEntry, editCont: HTMLElement, saveCont: HTMLElement) {
        if (!entry.control.value || !entry.control.valid) {
            entry.control.markAsTouched();
            return;
        }
        entry.subtask.title = entry.control.value;
        saveCont.classList.add('d-none');
        editCont.classList.remove('d-none');
        entry.control.disable();
        editCont.closest('li')?.classList.remove('editing');
        this.subtaskOutput.emit(this.subtaskEntries.map((item) => item.subtask));
    }

    /**
     * Removes a subtask from the local list by its index.
     * Emits the updated list to the parent component.
     * @param index - Index of the subtask to delete.
     */
    delete(index: number) {
        this.subtaskEntries.splice(index, 1);
        this.subtaskOutput.emit(this.subtaskEntries.map((item) => item.subtask));
    }

    /**
     * Create a new formcontrol for subtasks in the list
     * @param title subtask title
     * @returns
     */
    private createSubtaskItemEntry(title: string): FormControl<string> {
        return new FormControl(
            { value: title, disabled: true },
            {
                nonNullable: true,
                validators: [Validators.minLength(1), this.customValidator.containsOnlyWhitespaceValidator()],
            }
        );
    }

    /**
     * Restore previous state of subtask.
     * @param entry SubtaskEntry of given item
     * @param editCont Container containing the edit buttons
     * @param saveCont Container containing the save buttons
     */
    onSubtaskItemBlur(entry: SubtaskEntry, editCont: HTMLElement, saveCont: HTMLElement) {
        entry.control.setValue(entry.subtask.title);
        saveCont.classList.add('d-none');
        editCont.classList.remove('d-none');
        entry.control.disable();
        editCont.closest('li')?.classList.remove('editing');
    }
}
