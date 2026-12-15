import { Component, afterRenderEffect, computed, effect, input, output, signal, viewChild } from '@angular/core';
import { Combobox, ComboboxPopup, ComboboxWidget } from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import { OverlayModule } from '@angular/cdk/overlay';

@Component({
    imports: [Combobox, ComboboxPopup, ComboboxWidget, Listbox, Option, OverlayModule],
    selector: 'app-combobox-category',
    styleUrl: './combobox-category.scss',
    templateUrl: './combobox-category.html',
    host: {
        '(click)': 'markAsTouched()',
    },
})
export class ComboboxCategory {
    private readonly listbox = viewChild(Listbox);
    private readonly selectedValues = signal<string[]>([]);
    readonly popupExpanded = signal(false);
    private hasBeenTouched = false;
    readonly displayValue = computed(() => this.selectedValues()[0] || 'Select a Category');
    readonly labels = [{ value: 'Technical Task' }, { value: 'User Story' }];
    readonly initialCategory = input<string>('');
    readonly categoryOutput = output<string>();
    readonly touched = output<void>();

    /**
     * Keeps the active listbox item visible after rendering.
     * Initializes the selected category when the input value changes.
     */
    constructor() {
        afterRenderEffect(() => {
            this.listbox()?.scrollActiveItemIntoView();
        });

        effect(() => {
            const category = this.initialCategory();
            if (category) {
                this.selectedValues.set([category]);
            }
        });
    }

    /**
     * Confirms the current selection and closes the popup.
     * Emits the selected category or an empty string if no category is selected.
     * Also emits the touched event.
     */
    onCommit() {
        this.popupExpanded.set(false);
        if (this.selectedValues()[0] == undefined || this.selectedValues()[0] == null) {
            this.categoryOutput.emit('');
            this.touched.emit();
            return;
        }
        this.categoryOutput.emit(this.selectedValues()[0]);
        this.touched.emit();
    }

    /**
     * Updates the expanded state of the popup.
     * Emits the touched event when the popup is closed.
     * @param expanded - Whether the combobox popup is currently expanded.
     */
    onOpenOrClose(expanded: boolean) {
        this.popupExpanded.set(expanded);
        if (!expanded) {
            this.touched.emit();
        }
    }

    /**
     * Marks the category field as touched on its first interaction.
     * Emits the touched event only once.
     */
    markAsTouched() {
        if (!this.hasBeenTouched) {
            this.hasBeenTouched = true;
            this.touched.emit();
        }
    }

    /**
     * Clears the selected category and resets the touched state.
     * Emits an empty string to notify the parent component.
     */
    requestReset() {
        this.selectedValues.set([]);
        this.hasBeenTouched = false;
        this.categoryOutput.emit('');
    }
}
