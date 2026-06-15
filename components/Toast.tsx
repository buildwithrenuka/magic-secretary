'use client';

import type { Toast as ToastType } from '@/lib/types';

type Props = {
    toasts: ToastType[];
    onDismiss: (id: string) => void;
};

export function ToastContainer({ toasts, onDismiss }: Props) {
    return (
        <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm">
            {toasts.map((toast) => (
                <div
                    key={toast.id}
                    className={`cursor-panel ms-toast-enter px-4 py-3 flex items-center justify-between gap-3 text-sm shadow-xl
                        ${toast.type === 'error' ? 'border-danger bg-danger-subtle' : ''}
                        ${toast.type === 'success' ? 'border-cursor-accent/30 bg-cursor-accent/8' : ''}
                        ${toast.type === 'info' ? 'border-cursor-accent/25' : ''}`}
                >
                    <span className="text-cursor-text/90 text-sm">{toast.message}</span>
                    <button onClick={() => onDismiss(toast.id)} className="text-cursor-muted hover:text-cursor-text text-lg leading-none transition-colors">×</button>
                </div>
            ))}
        </div>
    );
}
