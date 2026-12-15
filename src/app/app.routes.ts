import { Routes } from '@angular/router';
import { ContentSummary } from './components/content-summary/content-summary';
import { ContentMain } from './components/content-main/content-main';
import { LogIn } from './components/log-in/log-in';
import { authGuard } from './guards/auth-guard';
import { unauthGuard } from './guards/unauth-guard';
import { SignUp } from './components/sign-up/sign-up';

export const routes: Routes = [
    {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full',
    },
    {
        path: 'login',
        component: LogIn,
        canActivate: [unauthGuard],
    },
    {
        path: 'sign-up',
        component: SignUp,
        canActivate: [unauthGuard],
    },
    {
        path: '',
        component: ContentMain,
        children: [
            {
                path: 'summary',
                component: ContentSummary,
                canActivate: [authGuard],
            },
            {
                path: 'add-task',
                loadComponent: () =>
                    import('./components/content-add-task/content-add-task').then((c) => c.ContentAddTask),
                canActivate: [authGuard],
            },
            {
                path: 'board',
                loadComponent: () => import('./components/content-board/content-board').then((c) => c.ContentBoard),
                canActivate: [authGuard],
            },
            {
                path: 'contacts',
                loadComponent: () =>
                    import('./components/content-contacts/content-contacts').then((c) => c.ContentContacts),
                canActivate: [authGuard],
            },
            {
                path: 'help',
                loadComponent: () => import('./components/content-help/content-help').then((c) => c.ContentHelp),
            },
            {
                path: 'privacy-policy',
                loadComponent: () =>
                    import('./components/content-privacy/content-privacy').then((c) => c.ContentPrivacy),
            },
            {
                path: 'legal-notice',
                loadComponent: () => import('./components/content-legal/content-legal').then((c) => c.ContentLegal),
            },
        ],
    },
    { path: '**', redirectTo: 'login' },
];
