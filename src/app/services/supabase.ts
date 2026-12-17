import { inject, Service } from '@angular/core';
import { createClient } from '@supabase/supabase-js';
import { Authentication } from './authentication';

@Service()
export class SupabaseService {
    private readonly supabaseUrl = 'https://wdfvpfxwppggrdlzfanz.supabase.co';
    private readonly supabaseKey = 'sb_publishable_stTg7e6nLWbJXhfVP8JIUw_I0ZxzNe4';

    /**
     * Supabase client.
     */
    readonly supabase = createClient(this.supabaseUrl, this.supabaseKey);

    /**
     * Temporary session client used for sign-up.
     */
    readonly signUp = createClient(this.supabaseUrl, this.supabaseKey, {
        auth: {
            persistSession: false,
            autoRefreshToken: false,
            detectSessionInUrl: false,
            storageKey: 'supabase-signup-auth',
        },
    });
}
