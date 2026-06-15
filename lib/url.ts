export function getAppBaseUrl(): string {
    return (process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000').replace(/\/$/, '');
}

export function appUrl(path: string): string {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    return `${getAppBaseUrl()}${normalized}`;
}
