import { Service, signal, inject, computed, WritableSignal, Signal } from '@angular/core';
import { IUser } from '../interfaces/iuser';
import { User } from '../components/models/user';
import { Toast, ToastType } from './toast';
import { SupabaseService } from './supabase';
import { TasksService } from './tasks-service';
import { StorageService } from './storage-service';

@Service()
export class ContactService {
    private readonly supabase = inject(SupabaseService).supabase;
    private readonly toastService = inject(Toast);
    private readonly taskService = inject(TasksService);
    private readonly storageService = inject(StorageService);
    userList: IUser[] = [];

    readonly users = signal<IUser[]>([]);
    readonly selectedUserID = signal<number | null>(null);
    readonly shouldScrollToSelectedUser = signal<boolean>(false);

    userPictures = signal<Map<number, string>>(new Map());

    /**
     * Fetch and sort users.
     */
    constructor() {
        this.getUsers();
    }

    /**
     * Remove channel subscribtions.
     */
    ngOnDestroy() {
        this.supabase.removeChannel(this.channelUserInsert);
        this.supabase.removeChannel(this.channelUserUpdate);
        this.supabase.removeChannel(this.channelUserDelete);
        this.userPictures().forEach((url) => {
            URL.revokeObjectURL(url);
        });
    }

    /**
     * Sort users alphabetically.
     * @returns void
     */
    sortUsers() {
        if (!this.userList) {
            return;
        }
        this.userList.sort((a, b) => a.name.localeCompare(b.name));
    }

    /**
     * Search the user list for at least one matching key-value pair. E.g. .has('email', value)
     * @param key - key of type IUser
     * @param value - value to search for
     * @returns boolean - true if this value exists for given key
     */
    has<UserKey extends keyof IUser>(key: UserKey, value: IUser[UserKey]) {
        return this.userList.some((user) => user[key] === value);
    }

    /**
     * Search the user list for at least one matching key-value pair and return this user. E.g. .get('email', value)
     * @param key - key of type IUser
     * @param value - value to search for
     * @returns IUser | undefined - valid IUser or undefined if no match has been found
     */
    get<UserKey extends keyof IUser>(key: UserKey, value: IUser[UserKey]) {
        return this.userList.find((user) => user[key] === value);
    }

    readonly groupedUsers = computed(() => {
        const userMap = new Map<string, IUser[]>();
        for (const user of this.userList) {
            const firstLetter = user.name.charAt(0).toUpperCase();
            if (!userMap.has(firstLetter)) {
                userMap.set(firstLetter, []);
            }
            userMap.get(firstLetter)?.push(user);
        }
        return userMap;
    });

    channelUserInsert = this.supabase
        .channel('use-insert-channel')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'user' }, (payload) => {
            this.users.update((list) => [...list, new User(payload.new)]);
            this.toastService.showToast('Contact succesfully created', ToastType.insertContact);
        })
        .subscribe();

    channelUserUpdate = this.supabase
        .channel('user-update-channel')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'user' }, (payload) => {
            this.users.update((list) =>
                list.map((user) => {
                    const now = user.id === payload.new['id'] ? { ...user, ...payload.new } : user;
                    this.updateLocalPicture(user);
                    return now;
                })
            );
            this.toastService.showToast('Contact succesfully updated', ToastType.updateContact);
        })
        .subscribe();

    channelUserDelete = this.supabase
        .channel('user-delete-channel')
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'user' }, (payload) => {
            this.users.update((list) => list.filter((user) => user.id != payload.old['id']));
            this.toastService.showToast('Contact succesfully deleted', ToastType.deleteContact);
        })
        .subscribe();

    /**
     * Get User from API, or null if email does not exist
     * @param email {string} email
     * @returns {Promise<IUser | null>} - User from API, or null if email does not exist.
     */
    async getUserByApiEmail(email: string): Promise<IUser | null> {
        let { data: user, error } = await this.supabase.from('user').select('*').eq('email', email).maybeSingle();
        return user && !error ? (user as IUser) : null;
    }

    /**
     * Get User from API, or null if uid does not exist
     * @param uid {string} uid
     * @returns {Promise<IUser | null>} - User from API, or null if uid does not exist.
     */
    async getUserByApiUid(uid: string): Promise<IUser | null> {
        let { data: user, error } = await this.supabase.from('user').select('*').eq('uid', uid).maybeSingle();
        return user && !error ? (user as IUser) : null;
    }

    /**
     * Fetch all users.
     * @returns void
     */
    async getUsers() {
        let { data: user, error } = await this.supabase.from('user').select('*');
        if (!user) return;
        this.users.set(user);
        this.userList = this.users();
        this.sortUsers();
        this.getPicturesWhenReady();
    }

    /**
     * Upload a user to databank.
     * @param user {User} - User to add to Supabase.
     * @param showToast {boolean} - show toast message, if possible.
     * @returns userid
     */
    async addUser(user: User, showToast: boolean = false) {
        if (showToast) {
            this.toastService.setTypeMatch(ToastType.insertContact);
        }
        const userData = user.getCleanAddJson();
        const { data, error } = await this.supabase.from('user').insert([userData]).select();
        return data?.[0];
    }

    /**
     * Delete User from databank.
     * @param id {number | null} - user id to delete.
     */
    async deleteApiUser(id: number | null) {
        this.toastService.setTypeMatch(ToastType.deleteContact);
        this.taskService.deleteApiUser(id);
        const response = await this.supabase.from('user').delete().eq('id', id);
        if (id) {
            this.storageService.deleteProfile(id);
        }
    }

    /**
     * Delete Authenticated user (currently logged in user) from databank.
     * @param id {number | null} - user id to delete.
     * @returns attempt to delete signed in user
     */
    async deleteAuthUser(id: number | null): Promise<boolean> {
        const pendingDeletion = this.userList.find((entry) => entry.id === id);
        if (pendingDeletion == undefined || !pendingDeletion.uid) {
            return false;
        }
        this.toastService.setTypeMatch(ToastType.deleteContact);
        this.taskService.deleteApiUser(id);
        const { data, error } = await this.supabase.functions.invoke('delete-auth-user', {
            body: { userId: pendingDeletion.uid },
        });
        if (error) {
            return false;
        } else if (id) {
            this.storageService.deleteProfile(id);
        }
        return true;
    }

    /**
     * Edit User on databank.
     * @param user {User} - user to be updated.
     * @param showToast {boolean} - show toast message, if possible.
     */
    async editUser(user: User, showToast: boolean = false) {
        if (showToast) {
            this.toastService.setTypeMatch(ToastType.updateContact);
        }
        const userData = user.getCleanAddJson();
        const { data, error } = await this.supabase.from('user').update([userData]).eq('id', user.id).select();
    }

    /**
     * Edit the profile picture of given user
     * @param user User to edit for
     * @param blob image data
     * @param showToast show toast message when user update channel responds
     */
    async editPicture(user: User, blob: Blob, showToast: boolean = false) {
        if (showToast) {
            this.toastService.setTypeMatch(ToastType.updateContact);
        }
        user.pictureUrl = await this.storageService.uploadProfile(user.id, blob);
        // update locally already, so that updating images will work without reloading
        const idx = this.users().findIndex((item) => item.id === user.id);
        if (idx >= 0) {
            this.users.update((list) =>
                list.map((item, i) => (i === idx ? { ...item, pictureUrl: user.pictureUrl } : item))
            );
        }
        const userData = user.getCleanAddJson();
        const { data, error } = await this.supabase.from('user').update([userData]).eq('id', user.id).select();
    }

    /**
     * Update local pictures in this.userPictures, as soon as
     * Authentication AND ContactService (users() !== []) are ready.
     * MUST be called from both services accordingly.
     */
    async getPicturesWhenReady() {
        for (const user of this.users()) {
            this.updateLocalPicture(user);
        }
    }

    /**
     * Update a single user in this.userPictures
     * @param user local user to update for from this.userPictures
     */
    async updateLocalPicture(user: IUser) {
        const blob = user.pictureUrl ? await this.storageService.getProfile(user.id) : null;
        if (blob) {
            const existingUrl = this.userPictures().get(user.id);
            if (existingUrl) {
                URL.revokeObjectURL(existingUrl);
            }
            const newUrl = URL.createObjectURL(blob);

            this.userPictures.update((map) => {
                const updated = new Map(map);
                updated.set(user.id, newUrl);
                return updated;
            });
        }
    }
}
