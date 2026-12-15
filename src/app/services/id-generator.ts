import { Service } from '@angular/core';
import { IImageAttachment } from '../interfaces/iattachement';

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

    /**
     * Find highest ID within images and start incrementing from there.
     * @param images IImageAttachment[]
     * @returns highest ID + 1
     */
    getNextFrom(images: IImageAttachment[]): number {
        let highestId = 0;

        for (const image of images) {
            if (image.id > highestId) {
                highestId = image.id;
            }
        }

        return highestId + 1;
    }
}
