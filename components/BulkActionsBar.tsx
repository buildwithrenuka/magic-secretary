'use client';

import { copy } from '@/lib/copy';

const A = copy.app;

type Props = {
    count: number;
    onAction: (action: 'markRead' | 'markUnread' | 'archive' | 'trash' | 'analyze') => void;
    loading?: boolean;
};

export function BulkActionsBar({ count, onAction, loading }: Props) {
    if (count === 0) return null;
    return (
        <div className="cursor-panel-flat px-4 py-2.5 mb-3 flex flex-wrap items-center gap-2 border border-cursor-accent/20 bg-cursor-accent/5">
            <span className="text-xs text-cursor-accent mr-1 font-display italic">{A.bulkSelected(count)}</span>
            <BulkBtn label={A.bulkRead} onClick={() => onAction('markRead')} disabled={loading} />
            <BulkBtn label={A.bulkUnread} onClick={() => onAction('markUnread')} disabled={loading} />
            <BulkBtn label={A.bulkArchive} onClick={() => onAction('archive')} disabled={loading} />
            <BulkBtn label={A.bulkTrash} onClick={() => onAction('trash')} disabled={loading} />
            <BulkBtn label={A.bulkAnalyze} onClick={() => onAction('analyze')} disabled={loading} primary />
        </div>
    );
}

function BulkBtn({ label, onClick, disabled, primary }: { label: string; onClick: () => void; disabled?: boolean; primary?: boolean }) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={`text-xs px-2.5 py-1.5 rounded-full font-medium disabled:opacity-50 transition-all
                ${primary ? 'cursor-btn-primary py-1.5 px-3 text-xs' : 'cursor-btn-secondary py-1.5 px-3 text-xs'}`}
        >
            {label}
        </button>
    );
}
