'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { StatsBar } from '@/components/StatsBar';
import { EmailList } from '@/components/EmailList';
import { EmailDetail } from '@/components/EmailDetail';
import { DraftPanel } from '@/components/DraftPanel';
import { CalendarModal } from '@/components/CalendarModal';
import { ChatPanel } from '@/components/ChatPanel';
import { CalendarView } from '@/components/CalendarView';
import { BulkActionsBar } from '@/components/BulkActionsBar';
import { ReminderModal } from '@/components/ReminderModal';
import { RemindersBar } from '@/components/RemindersBar';
import { ToastContainer } from '@/components/Toast';
import { AppShell } from '@/components/AppShell';
import { SectionTransition } from '@/components/ui/SectionTransition';
import { ThemeToggle } from '@/components/ThemeToggle';
import {
    type PersonaFilter,
    loadStoredDemoMode,
    loadStoredPersona,
    DEMO_MODE_STORAGE_KEY,
    PERSONA_STORAGE_KEY,
} from '@/components/PersonaSelector';
import { PERSONA_LIST } from '@/lib/personas';
import type {
    CalendarEventItem,
    EmailItem,
    EmailStats,
    NavSection,
    Reminder,
    Toast,
    UrgencyActionResult,
} from '@/lib/types';
import { uniqueId } from '@/lib/id';
import { copy } from '@/lib/copy';
import { trackClientEvent } from '@/components/UsageTracker';

const A = copy.app;
const T = copy.toasts;

const DEFAULT_STATS: EmailStats = { total: 0, unread: 0, p1: 0, p2: 0, p3: 0 };

type DashboardProps = {
    justConnected?: boolean;
    initialPersona?: string | null;
};

export function Dashboard({ justConnected, initialPersona }: DashboardProps) {
    const [section, setSection] = useState<NavSection>('inbox');
    const [emails, setEmails] = useState<EmailItem[]>([]);
    const [stats, setStats] = useState<EmailStats>(DEFAULT_STATS);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [analyzing, setAnalyzing] = useState(false);
    const [analyzingId, setAnalyzingId] = useState<string | null>(null);
    const [draftOpen, setDraftOpen] = useState(false);
    const [calendarOpen, setCalendarOpen] = useState(false);
    const [events, setEvents] = useState<CalendarEventItem[]>([]);
    const [connectionError, setConnectionError] = useState<string>();
    const [calendarError, setCalendarError] = useState<string>();
    const [calendarConnected, setCalendarConnected] = useState<boolean>();
    const [calendarLoading, setCalendarLoading] = useState(true);
    const [loading, setLoading] = useState(true);
    const [bulkLoading, setBulkLoading] = useState(false);
    const [mobileNav, setMobileNav] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [toasts, setToasts] = useState<Toast[]>([]);
    const [persona, setPersona] = useState<PersonaFilter>('startup-founder');
    const [demoMode, setDemoMode] = useState(true);
    const [personaReady, setPersonaReady] = useState(false);
    const [reminderOpen, setReminderOpen] = useState(false);
    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [dueReminders, setDueReminders] = useState<Reminder[]>([]);
    const notifiedReminderIds = useRef<Set<string>>(new Set());
    const demoTracked = useRef(false);

    const selectedEmail = emails.find((e) => e.id === selectedId) ?? null;

    useEffect(() => {
        if (initialPersona && PERSONA_LIST.some((p) => p.id === initialPersona)) {
            setPersona(initialPersona as PersonaFilter);
            localStorage.setItem(PERSONA_STORAGE_KEY, initialPersona);
            setDemoMode(true);
            localStorage.setItem(DEMO_MODE_STORAGE_KEY, '1');
        } else {
            setPersona(loadStoredPersona());
            // After OAuth, load the real inbox — not demo data.
            if (justConnected) {
                setDemoMode(false);
                localStorage.setItem(DEMO_MODE_STORAGE_KEY, '0');
            } else {
                setDemoMode(loadStoredDemoMode());
            }
        }
        setPersonaReady(true);
    }, [initialPersona, justConnected]);

    useEffect(() => {
        if (!personaReady || !demoMode || demoTracked.current) return;
        demoTracked.current = true;
        trackClientEvent('demo_open', { persona });
    }, [personaReady, demoMode, persona]);

    const effectivePersona = persona === 'all' ? 'startup-founder' : persona;

    const addToast = useCallback((message: string, type: Toast['type'] = 'success') => {
        const id = uniqueId('toast-');
        setToasts((prev) => [...prev, { id, message, type }]);
        setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
    }, []);

    const notifyUrgency = useCallback((urgency?: UrgencyActionResult, burningCount?: number) => {
        if (!urgency) return;
        if (urgency.oooSent) {
            const count = urgency.oooSentCount ?? 1;
            const msg =
                count > 1
                    ? T.oooSentBulk(count)
                    : urgency.oooSimulated
                      ? T.oooSimulated
                      : T.oooSent;
            addToast(msg, urgency.oooSimulated ? 'info' : 'success');
        }
        if (urgency.smsSent) {
            const count = urgency.smsSentCount ?? 1;
            const msg =
                count > 1
                    ? T.smsSentBulk(count)
                    : urgency.smsSimulated
                      ? T.smsSimulated
                      : T.smsSent;
            addToast(msg, urgency.smsSimulated ? 'info' : 'success');
        } else if ((burningCount ?? 0) > 0 && !urgency.errors.length) {
            addToast(T.smsNoneNew, 'info');
        }
        urgency.errors.forEach((err) => addToast(err, 'error'));
    }, [addToast]);

    const loadEmails = useCallback(async (q?: string, personaFilter?: PersonaFilter, demo?: boolean) => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (q) params.set('q', q);
            const p = personaFilter ?? persona;
            if (p) params.set('persona', p);
            if (demo ?? demoMode) params.set('demo', '1');
            const qs = params.toString();
            const useLive = !(demo ?? demoMode);
            const res = await fetch(`/api/emails${qs ? `?${qs}` : ''}`, { credentials: 'same-origin' });
            const data = await res.json();
            if (res.status === 401 || data.code === 'no_session') {
                window.location.href = '/welcome';
                return;
            }
            setEmails(data.emails ?? []);
            setStats(data.stats ?? DEFAULT_STATS);
            setConnectionError(data.error);
            if (useLive && data.error?.includes('not connected')) {
                window.location.href = '/welcome';
            }
            notifyUrgency(data.urgency, data.stats?.p1);
        } catch {
            addToast(T.loadEmailsFailed, 'error');
        } finally {
            setLoading(false);
        }
    }, [addToast, persona, demoMode, notifyUrgency]);

    const loadCalendar = useCallback(async () => {
        setCalendarLoading(true);
        try {
            const res = await fetch('/api/calendar', { cache: 'no-store' });
            const data = await res.json();
            setEvents(data.events ?? []);
            setCalendarError(data.error);
            setCalendarConnected(data.connected);
        } catch {
            addToast(T.loadCalendarFailed, 'error');
        } finally {
            setCalendarLoading(false);
        }
    }, [addToast]);

    const loadConnectionStatus = useCallback(async () => {
        try {
            const res = await fetch('/api/connect/status', { cache: 'no-store' });
            const data = await res.json();
            setCalendarConnected(data.googlecalendar === 'connected');
        } catch {
            // non-fatal
        }
    }, []);

    const loadReminders = useCallback(async () => {
        try {
            const res = await fetch('/api/reminders', { cache: 'no-store' });
            const data = await res.json();
            if (!res.ok) return;
            setReminders(data.reminders ?? []);
            const due: Reminder[] = data.due ?? [];
            setDueReminders(due);

            for (const r of due) {
                if (notifiedReminderIds.current.has(r.id)) continue;
                notifiedReminderIds.current.add(r.id);
                addToast(T.reminderDue(r.subject), 'info');
                if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                    new Notification('Magic Secretary', {
                        body: T.reminderDue(r.subject),
                        tag: r.id,
                    });
                }
            }
        } catch {
            // non-fatal
        }
    }, [addToast]);

    useEffect(() => {
        if (!personaReady || demoMode) return;

        const es = new EventSource('/api/inbox/events');
        es.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data) as {
                    type?: string;
                    urgency?: UrgencyActionResult;
                };
                if (data.type !== 'inbox_updated') return;
                loadEmails(searchQuery || undefined);
                if (data.urgency) notifyUrgency(data.urgency);
            } catch {
                // ignore malformed SSE payloads
            }
        };

        return () => es.close();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- live inbox refresh on push only
    }, [personaReady, demoMode]);

    useEffect(() => {
        if (!personaReady) return;
        loadEmails(searchQuery || undefined);
        loadCalendar();
        loadConnectionStatus();
        loadReminders();
        if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
            Notification.requestPermission().catch(() => undefined);
        }
        const interval = setInterval(loadReminders, 30_000);
        return () => clearInterval(interval);
        // eslint-disable-next-line react-hooks/exhaustive-deps -- reload inbox when persona or demo source changes
    }, [personaReady, persona, demoMode]);

    function handlePersonaChange(next: PersonaFilter) {
        setPersona(next);
        localStorage.setItem(PERSONA_STORAGE_KEY, next);
        setSelectedId(null);
        setSelectedIds(new Set());
    }

    function handleDemoModeChange(next: boolean) {
        setDemoMode(next);
        localStorage.setItem(DEMO_MODE_STORAGE_KEY, next ? '1' : '0');
        setSelectedId(null);
        setSelectedIds(new Set());
    }

    const calendarPromptShown = useRef(false);

    useEffect(() => {
        if (calendarConnected === false && !calendarPromptShown.current) {
            calendarPromptShown.current = true;
            addToast(T.calendarPrompt, 'info');
        }
    }, [calendarConnected, addToast]);

    const connectedToastShown = useRef(false);

    useEffect(() => {
        if (justConnected && !connectedToastShown.current) {
            connectedToastShown.current = true;
            addToast(T.connected);
        }
    }, [justConnected, addToast]);

    async function handleAnalyze() {
        if (!selectedId) return;
        setAnalyzing(true);
        setAnalyzingId(selectedId);
        try {
            const res = await fetch(`/api/emails/${selectedId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ persona: effectivePersona }),
            });
            const data = await res.json();
            if (data.email) {
                setEmails((prev) => prev.map((e) => (e.id === selectedId ? data.email : e)));
                if (data.usedAi) addToast(T.analysisUsedAi, 'info');
                else if (data.triageSource === 'rule') addToast(T.analysisRulesOnly, 'success');
                else addToast(T.analysisComplete);
                notifyUrgency(data.urgency);
                const params = new URLSearchParams();
                if (persona) params.set('persona', persona);
                if (demoMode) params.set('demo', '1');
                const qs = params.toString();
                const newStats = await fetch(`/api/emails${qs ? `?${qs}` : ''}`).then((r) => r.json());
                setStats(newStats.stats ?? stats);
            }
        } catch {
            addToast(T.analysisFailed, 'error');
        } finally {
            setAnalyzing(false);
            setAnalyzingId(null);
        }
    }

    async function handleDraftSave(draft: string, send: boolean) {
        if (!selectedId) return;
        try {
            const res = await fetch('/api/emails/draft', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messageId: selectedId, draft, send }),
            });
            const data = await res.json();
            if (data.success) {
                addToast(send ? T.draftSent : T.draftSaved);
                if (send) loadEmails(searchQuery || undefined);
            } else {
                addToast(data.error ?? T.genericFailed, 'error');
            }
        } catch {
            addToast(T.draftFailed, 'error');
        }
    }

    async function handleCreateReminder(remindAt: string, note: string) {
        if (!selectedEmail) return;
        try {
            const res = await fetch('/api/reminders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    emailId: selectedEmail.id,
                    subject: selectedEmail.subject,
                    note,
                    remindAt,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            addToast(T.reminderSet);
            loadReminders();
        } catch (err) {
            addToast(err instanceof Error ? err.message : T.reminderFailed, 'error');
        }
    }

    async function handleReminderStatus(id: string, status: 'done' | 'dismissed') {
        try {
            await fetch(`/api/reminders/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status }),
            });
            loadReminders();
        } catch {
            addToast(T.genericFailed, 'error');
        }
    }

    function handleOpenReminderEmail(emailId: string | null) {
        if (emailId) {
            setSection('inbox');
            setSelectedId(emailId);
        }
    }

    async function handleCreateCalendar(data: {
        title: string;
        attendee: string;
        start: string;
        end: string;
        description: string;
    }) {
        try {
            const res = await fetch('/api/calendar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            const result = await res.json();
            if (result.success) {
                addToast(T.inviteSent);
                loadCalendar();
            } else {
                addToast(result.error ?? T.genericFailed, 'error');
            }
        } catch {
            addToast(T.inviteFailed, 'error');
        }
    }

    async function handleBulkAction(action: 'markRead' | 'markUnread' | 'archive' | 'trash' | 'analyze') {
        const ids = Array.from(selectedIds);
        if (!ids.length) return;
        setBulkLoading(true);
        try {
            const res = await fetch('/api/emails/bulk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids, action, persona: effectivePersona }),
            });
            const data = await res.json();
            if (data.success) {
                if (action === 'analyze' && data.emails) {
                    setEmails((prev) =>
                        prev.map((e) => data.emails.find((a: EmailItem) => a.id === e.id) ?? e),
                    );
                    addToast(T.bulkAnalyzed(ids.length));
                    (data.urgency as UrgencyActionResult[] | undefined)?.forEach(notifyUrgency);
                } else {
                    addToast(T.bulkUpdated(ids.length));
                    loadEmails(searchQuery || undefined);
                }
                setSelectedIds(new Set());
            }
        } catch {
            addToast(T.bulkFailed, 'error');
        } finally {
            setBulkLoading(false);
        }
    }

    function toggleCheck(id: string) {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }

    function selectAll() {
        if (selectedIds.size === emails.length) setSelectedIds(new Set());
        else setSelectedIds(new Set(emails.map((e) => e.id)));
    }

    useEffect(() => {
        function onKey(e: KeyboardEvent) {
            if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
            if (e.key === 'a' && selectedId) handleAnalyze();
            if (e.key === 'r' && selectedEmail?.analysis) setDraftOpen(true);
            if (e.key === 'c' && selectedEmail?.analysis) setCalendarOpen(true);
            if (e.key === 'Escape') {
                setDraftOpen(false);
                setCalendarOpen(false);
            }
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    return (
        <AppShell>
        <div className="min-h-screen flex">
            <Sidebar
                active={section}
                onNavigate={setSection}
                mobileOpen={mobileNav}
                onCloseMobile={() => setMobileNav(false)}
                persona={persona}
                demoMode={demoMode}
                onPersonaChange={handlePersonaChange}
                onDemoModeChange={handleDemoModeChange}
                onToast={addToast}
                onUrgency={notifyUrgency}
            />

            <main className="flex-1 min-w-0 flex flex-col p-4 md:p-6 overflow-auto">
                <div className="flex items-center gap-3 mb-4 md:hidden">
                    <button onClick={() => setMobileNav(true)} className="cursor-btn-secondary text-sm py-2 ms-press">
                        {A.menu}
                    </button>
                    <ThemeToggle compact className="ml-auto" />
                </div>

                <SectionTransition id={section} className="flex-1 flex flex-col min-h-0">
                {section === 'inbox' && (
                    <>
                        <StatsBar stats={stats} connectionError={connectionError} demoMode={demoMode} />
                        <RemindersBar
                            reminders={reminders}
                            due={dueReminders}
                            onOpenEmail={handleOpenReminderEmail}
                            onDismiss={(id) => handleReminderStatus(id, 'dismissed')}
                            onDone={(id) => handleReminderStatus(id, 'done')}
                        />
                        <div className="mb-3 flex gap-2">
                            <input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') loadEmails(searchQuery || undefined);
                                }}
                                placeholder={A.searchPlaceholder}
                                className="cursor-input flex-1 font-display text-xs"
                            />
                            <button
                                onClick={() => loadEmails(searchQuery || undefined)}
                                className="cursor-btn-secondary shrink-0 text-sm"
                            >
                                {A.search}
                            </button>
                        </div>
                        <BulkActionsBar
                            count={selectedIds.size}
                            onAction={handleBulkAction}
                            loading={bulkLoading}
                        />
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1">
                            <div className={loading ? 'opacity-50 pointer-events-none' : ''}>
                                <EmailList
                                    emails={emails}
                                    selectedId={selectedId}
                                    selectedIds={selectedIds}
                                    onSelect={setSelectedId}
                                    onToggleCheck={toggleCheck}
                                    onSelectAll={selectAll}
                                    analyzingId={analyzingId}
                                />
                            </div>
                            <div className="mobile-hidden lg:block">
                                <EmailDetail
                                    email={selectedEmail}
                                    analyzing={analyzing}
                                    onAnalyze={handleAnalyze}
                                    onOpenDraft={() => setDraftOpen(true)}
                                    onOpenCalendar={() => setCalendarOpen(true)}
                                    onOpenReminder={() => setReminderOpen(true)}
                                />
                            </div>
                        </div>
                        {selectedEmail && (
                            <div className="lg:hidden mt-4">
                                <EmailDetail
                                    email={selectedEmail}
                                    analyzing={analyzing}
                                    onAnalyze={handleAnalyze}
                                    onOpenDraft={() => setDraftOpen(true)}
                                    onOpenCalendar={() => setCalendarOpen(true)}
                                    onOpenReminder={() => setReminderOpen(true)}
                                />
                            </div>
                        )}
                    </>
                )}

                {section === 'calendar' && (
                    <CalendarView
                        events={events}
                        loading={calendarLoading}
                        error={calendarError}
                        connected={calendarConnected}
                        onConnect={() => { window.location.href = '/api/connect/googlecalendar'; }}
                        onRefresh={loadCalendar}
                    />
                )}

                {section === 'chat' && <ChatPanel useAgent={false} personaId={effectivePersona} />}
                </SectionTransition>
            </main>

            <aside className="hidden xl:block w-[300px] shrink-0 p-4 pl-0 border-l border-subtle">
                {section !== 'chat' && <ChatPanel useAgent={false} personaId={effectivePersona} />}
            </aside>

            <DraftPanel
                email={selectedEmail}
                open={draftOpen}
                onClose={() => setDraftOpen(false)}
                onSave={handleDraftSave}
            />

            <CalendarModal
                email={selectedEmail}
                open={calendarOpen}
                onClose={() => setCalendarOpen(false)}
                onCreate={handleCreateCalendar}
            />

            <ReminderModal
                email={selectedEmail}
                open={reminderOpen}
                onClose={() => setReminderOpen(false)}
                onSave={handleCreateReminder}
            />

            <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
        </div>
        </AppShell>
    );
}
