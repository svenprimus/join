export interface IImageAttachment {
    id: number;
    name: string;
    blob: Blob;
    previewUrl: string;
    size: number;
    type: string;
}