import { Service } from '@angular/core';

@Service()
export class IdGenerator {
    private static id: number = 0;

    /**
     * Get a unique number that is always incremented and never touched again.
     * @returns sequential number
     */
    get(): number {
        return IdGenerator.id++;
    }
}
