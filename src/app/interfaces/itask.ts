import { Status, Priority } from './enums';
import { IImageMetadata } from './iattachement';

export interface ITask {
    id: number;
    created_at: string;
    title: string;
    description: string;
    category: 'User Story' | 'Technical Task';
    due_date: string;
    priority: Priority;
    status: Status;
    user_ids: number[];
    subtasks: ISubtask[];
    attachments: IImageMetadata[];
}

export interface ITaskUser {
    id: number;
    name: string;
}

export interface ISubtask {
    title: string;
    completed: boolean;
}
