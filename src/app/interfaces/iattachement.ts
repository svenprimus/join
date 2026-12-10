export interface IImageMetadata {
    id: number;
    name: string;
    size: number;
    type: string;
}

export interface IImageAttachment extends IImageMetadata {
    blob: Blob;
    previewUrl: string;
}
