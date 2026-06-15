'use client';

import { useState, useRef, useEffect } from 'react';
import type { ChatMessage, PersonaId } from '@/lib/types';
import { copy } from '@/lib/copy';
import { uniqueId } from '@/lib/id';
import { ThinkingDots } from './ThinkingDots';
import { PanelChrome } from '@/components/ui/PanelChrome';

const A = copy.app;

type Props = {
    useAgent?: boolean;
    personaId?: PersonaId;
};

export function ChatPanel({ useAgent = true, personaId }: Props) {
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: '0',
            role: 'assistant',
            content: A.companionGreeting,
            timestamp: new Date().toISOString(),
        },
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, loading]);

    async function send() {
        if (!input.trim() || loading) return;
        const userMsg: ChatMessage = {
            id: uniqueId('msg-'),
            role: 'user',
            content: input.trim(),
            timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, userMsg]);
        setInput('');
        setLoading(true);
        try {
            const history = messages.map((m) => ({ role: m.role, content: m.content }));
            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: userMsg.content, history, useAgent, persona: personaId }),
            });
            const data = await res.json();
            const isFaq = data.source === 'faq';
            setMessages((prev) => [...prev, {
                id: uniqueId('msg-'),
                role: 'assistant',
                content: data.reply ?? data.error ?? copy.toasts.genericFailed,
                timestamp: new Date().toISOString(),
                meta: isFaq ? { source: 'faq' as const } : undefined,
            }]);
        } catch {
            setMessages((prev) => [...prev, {
                id: uniqueId('msg-'),
                role: 'assistant',
                content: A.companionError,
                timestamp: new Date().toISOString(),
            }]);
        } finally {
            setLoading(false);
        }
    }

    return (
        <PanelChrome title={A.panelCompanion} className="h-[calc(100vh-48px)]">
            <div className="px-4 py-3 border-b border-subtle bg-surface-header">
                <div className="cursor-label mb-1">{A.companionEyebrow}</div>
                <h2 className="text-sm font-display tracking-tight">{A.companionTitle}</h2>
                <p className="text-xs text-cursor-muted mt-0.5 font-display">
                    {useAgent ? A.companionAgent : A.companionDirect}
                    {' · '}
                    {A.companionFaqHint}
                </p>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`max-w-[92%] ${
                            msg.role === 'user' ? 'ml-auto' : ''
                        }`}
                    >
                        {msg.role === 'assistant' && msg.meta?.source === 'faq' && (
                            <span className="text-[10px] uppercase tracking-wider text-cursor-text-subtle font-display mb-1 block">
                                {A.companionInstant}
                            </span>
                        )}
                        <div
                            className={`p-3.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                                msg.role === 'user'
                                    ? 'bg-cursor-accent/15 border border-cursor-accent/30 text-cursor-text'
                                    : 'cursor-inset text-cursor-muted border border-subtle'
                            }`}
                        >
                            {msg.content}
                        </div>
                    </div>
                ))}
                {loading && <ThinkingDots />}
                <div ref={bottomRef} />
            </div>

            <div className="p-3 border-t border-subtle flex gap-2 bg-surface-footer">
                <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
                    }}
                    placeholder={A.companionPlaceholder}
                    className="cursor-input flex-1 py-2.5 text-sm"
                />
                <button onClick={send} disabled={loading || !input.trim()} className="cursor-btn-primary px-4 py-2 text-sm disabled:opacity-50">
                    {A.companionSend}
                </button>
            </div>
        </PanelChrome>
    );
}
