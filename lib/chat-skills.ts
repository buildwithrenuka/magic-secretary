import { fetchEmails, getEmailStats } from '@/lib/gmail-service';
import { createCalendarEvent, fetchCalendarEvents } from '@/lib/calendar-service';
import { getConnectionStatus } from '@/lib/corsair-init';
import type { EmailItem, PersonaId } from '@/lib/types';

export type ChatSkillResult = { reply: string; source: string };

function normalize(text: string): string {
    return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

/* ------------------------------------------------------------------ *
 * Mailbox queries — answered from real inbox data, no OpenAI key.
 * ------------------------------------------------------------------ */

function isMailboxQuery(n: string): 'stats' | 'urgent' | 'summary' | null {
    const mentionsMail = /\b(email|emails|mail|mailbox|inbox|message|messages)\b/.test(n);
    if (/\b(urgent|critical|important|p1|priority|burning)\b/.test(n) && mentionsMail) return 'urgent';
    if (/\b(unread|how many|how much|number of|count|total)\b/.test(n) && mentionsMail) return 'stats';
    if (
        (/\b(summary|summarise|summarize|overview|status|recap|what'?s in|whats in|brief)\b/.test(n) &&
            mentionsMail) ||
        /\b(inbox summary|mailbox summary|inbox overview|inbox status)\b/.test(n)
    ) {
        return 'summary';
    }
    return null;
}

function senderName(email: EmailItem): string {
    return (email.from || email.fromEmail || 'Unknown sender').split('<')[0].trim();
}

function listEmails(emails: EmailItem[], max = 5): string {
    return emails
        .slice(0, max)
        .map((e, i) => `${i + 1}. **${senderName(e)}** — ${e.subject || '(no subject)'}`)
        .join('\n');
}

async function answerMailbox(
    intent: 'stats' | 'urgent' | 'summary',
    personaId?: PersonaId,
): Promise<ChatSkillResult> {
    const { emails } = await fetchEmails({ maxResults: 15, personaId: personaId ?? 'all' });
    const stats = await getEmailStats(emails);

    if (intent === 'urgent') {
        const p1 = emails.filter((e) => e.analysis?.priority === 'P1');
        const p2 = emails.filter((e) => e.analysis?.priority === 'P2');
        if (!p1.length && !p2.length) {
            return {
                reply: `Good news — no P1 (critical) or P2 (high) emails in your latest ${emails.length} messages. ${stats.unread} unread in total.`,
                source: 'skill-mailbox',
            };
        }
        const parts: string[] = [];
        if (p1.length) parts.push(`**${p1.length} critical (P1):**\n${listEmails(p1)}`);
        if (p2.length) parts.push(`**${p2.length} high priority (P2):**\n${listEmails(p2)}`);
        return { reply: parts.join('\n\n'), source: 'skill-mailbox' };
    }

    if (intent === 'stats') {
        return {
            reply: `Here's your inbox right now:\n• **${stats.total}** emails loaded\n• **${stats.unread}** unread\n• **${stats.p1}** critical (P1), **${stats.p2}** high (P2), **${stats.p3}** normal (P3)`,
            source: 'skill-mailbox',
        };
    }

    // summary
    const topUrgent = emails.filter((e) => e.analysis?.priority === 'P1' || e.analysis?.priority === 'P2');
    const lines = [
        `**Inbox summary** (${stats.total} loaded, ${stats.unread} unread):`,
        `• Critical (P1): ${stats.p1}   • High (P2): ${stats.p2}   • Normal (P3): ${stats.p3}`,
    ];
    if (topUrgent.length) {
        lines.push('', '**Needs attention first:**', listEmails(topUrgent, 5));
    } else {
        lines.push('', 'Nothing urgent — no P1/P2 mail in the latest batch.');
    }
    return { reply: lines.join('\n'), source: 'skill-mailbox' };
}

/* ------------------------------------------------------------------ *
 * Meeting scheduling — parsed deterministically, no OpenAI key.
 * ------------------------------------------------------------------ */

function isScheduleRequest(n: string): boolean {
    return (
        /\b(schedule|set ?up|book|arrange|create|add|put|plan)\b/.test(n) &&
        /\b(meeting|call|appointment|event|sync|invite|catch ?up|1:1|one on one)\b/.test(n)
    );
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/** "now" expressed as IST wall-clock (server runs in UTC). */
function istNow(): Date {
    return new Date(Date.now() + 330 * 60_000);
}

function pad(n: number): string {
    return String(n).padStart(2, '0');
}

/** Format a Y/M/D/H/M as a timezone-less local datetime string for Google + Asia/Kolkata. */
function toLocalIso(y: number, mo: number, d: number, h: number, mi: number): string {
    return `${y}-${pad(mo)}-${pad(d)}T${pad(h)}:${pad(mi)}:00`;
}

type ParsedMeeting =
    | { ok: true; title: string; attendee: string; start: string; end: string; whenLabel: string }
    | { ok: false; missing: string };

function parseDate(n: string, base: Date): { y: number; mo: number; d: number } | null {
    const y0 = base.getUTCFullYear();
    const mo0 = base.getUTCMonth() + 1;
    const d0 = base.getUTCDate();
    const mk = (offsetDays: number) => {
        const dt = new Date(Date.UTC(y0, mo0 - 1, d0 + offsetDays));
        return { y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
    };

    if (/\bday after tomorrow\b/.test(n)) return mk(2);
    if (/\btomorrow\b/.test(n)) return mk(1);
    if (/\btoday\b|\btonight\b/.test(n)) return mk(0);

    for (let i = 0; i < WEEKDAYS.length; i++) {
        if (new RegExp(`\\b${WEEKDAYS[i]}\\b`).test(n)) {
            const todayDow = base.getUTCDay();
            let delta = (i - todayDow + 7) % 7;
            if (delta === 0) delta = 7; // "next monday" semantics for the same weekday
            return mk(delta);
        }
    }

    // DD/MM or DD-MM (day first, common in IN)
    const dm = n.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
    if (dm) {
        const d = Number(dm[1]);
        const mo = Number(dm[2]);
        let y = dm[3] ? Number(dm[3]) : y0;
        if (y < 100) y += 2000;
        if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) return { y, mo, d };
    }

    // "on 20 june" / "june 20"
    const months = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
    for (let i = 0; i < months.length; i++) {
        const re1 = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${months[i]}\\b`);
        const re2 = new RegExp(`\\b${months[i]}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`);
        const m = n.match(re1) || n.match(re2);
        if (m) return { y: y0, mo: i + 1, d: Number(m[1]) };
    }
    return null;
}

function parseTime(n: string): { h: number; mi: number } | null {
    const ampm = n.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
    if (ampm) {
        let h = Number(ampm[1]) % 12;
        if (ampm[3] === 'pm') h += 12;
        return { h, mi: ampm[2] ? Number(ampm[2]) : 0 };
    }
    const h24 = n.match(/\b(\d{1,2}):(\d{2})\b/);
    if (h24) {
        const h = Number(h24[1]);
        const mi = Number(h24[2]);
        if (h <= 23 && mi <= 59) return { h, mi };
    }
    const bare = n.match(/\bat (\d{1,2})\b/);
    if (bare) {
        let h = Number(bare[1]);
        if (h >= 1 && h <= 7) h += 12; // assume afternoon for 1–7 ("at 3" => 15:00)
        if (h <= 23) return { h, mi: 0 };
    }
    return null;
}

function parseDurationMinutes(n: string): number {
    const m = n.match(/\bfor (\d+)\s*(min|mins|minute|minutes|hour|hours|hr|hrs)\b/);
    if (m) {
        const v = Number(m[1]);
        return /hour|hr/.test(m[2]) ? v * 60 : v;
    }
    if (/\bhalf an hour\b/.test(n)) return 30;
    if (/\ban hour\b|\b1 hour\b/.test(n)) return 60;
    return 30;
}

function cleanTitle(t: string): string {
    return t
        .replace(/\s+(with|on|at|tomorrow|today|next|this)\b.*$/i, '')
        .replace(/\s+for\s+\d+.*$/i, '')
        .trim();
}

function parseTitle(raw: string, attendeeName: string): string {
    // Topic keywords are the strongest signal — check them before the looser "for".
    const topic = raw.match(/\b(?:about|titled|regarding|re:|on the topic of)\s+["']?([^"'\n.]{3,60})/i);
    if (topic) {
        const t = cleanTitle(topic[1]);
        if (t) return t;
    }
    // "for X" only when X isn't a duration/date.
    const forMatch = raw.match(/\bfor\s+["']?([^"'\n.]{3,60})/i);
    if (forMatch) {
        const t = cleanTitle(forMatch[1]);
        if (t && !/^\d|^(a |an )?(min|minute|hour|hr)|tomorrow|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday/i.test(t)) {
            return t;
        }
    }
    return defaultTitle(attendeeName);
}

function defaultTitle(attendeeName: string): string {
    return attendeeName ? `Meeting with ${attendeeName}` : 'Meeting';
}

function parseMeeting(raw: string): ParsedMeeting {
    const n = normalize(raw);
    const emailMatch = raw.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
    const attendee = emailMatch ? emailMatch[0] : '';
    const withName = n.match(/\bwith\s+([a-z][a-z .'-]{1,40}?)(?:\s+(?:on|at|about|tomorrow|today|next|this)\b|$)/);
    const attendeeName = attendee
        ? attendee.split('@')[0].replace(/[._]/g, ' ')
        : withName
          ? withName[1].trim()
          : '';

    const date = parseDate(n, istNow());
    const time = parseTime(n);

    if (!date && !time) return { ok: false, missing: 'a date and a time' };
    if (!date) return { ok: false, missing: 'a date (e.g. "tomorrow" or "20 June")' };
    if (!time) return { ok: false, missing: 'a time (e.g. "3pm" or "15:30")' };

    const durationMin = parseDurationMinutes(n);
    const start = toLocalIso(date.y, date.mo, date.d, time.h, time.mi);

    const endTotal = time.h * 60 + time.mi + durationMin;
    const endH = Math.floor(endTotal / 60) % 24;
    const endMi = endTotal % 60;
    const end = toLocalIso(date.y, date.mo, date.d, endH, endMi);

    const title = parseTitle(raw, attendeeName);
    const whenLabel = `${date.d}/${date.mo}/${date.y} at ${pad(time.h)}:${pad(time.mi)} IST (${durationMin} min)`;
    return { ok: true, title, attendee, start, end, whenLabel };
}

async function scheduleMeeting(raw: string): Promise<ChatSkillResult> {
    const parsed = parseMeeting(raw);
    if (!parsed.ok) {
        return {
            reply: `I can schedule that without AI — I just need ${parsed.missing}.\n\nTry: *"Schedule a meeting with priya@acme.com tomorrow at 3pm for 30 minutes about the launch"*.`,
            source: 'skill-schedule',
        };
    }

    const status = await getConnectionStatus().catch(() => null);
    if (status?.googlecalendar !== 'connected') {
        return {
            reply: 'Google Calendar is not connected, so I can\'t create the event yet. Connect it in the Calendar tab, then ask me again.',
            source: 'skill-schedule',
        };
    }

    try {
        await createCalendarEvent({
            title: parsed.title,
            attendee: parsed.attendee,
            start: parsed.start,
            end: parsed.end,
        });
        const who = parsed.attendee ? ` Invitation sent to **${parsed.attendee}**.` : '';
        return {
            reply: `Done — I scheduled **"${parsed.title}"** for **${parsed.whenLabel}**.${who}`,
            source: 'skill-schedule',
        };
    } catch (err) {
        const msg = err instanceof Error ? err.message : 'Calendar API error';
        return {
            reply: `I couldn't create the event: ${msg}. Please check Calendar access and try again.`,
            source: 'skill-schedule',
        };
    }
}

/* ------------------------------------------------------------------ *
 * Calendar lookups — "what's on my calendar", no key.
 * ------------------------------------------------------------------ */

function isCalendarQuery(n: string): boolean {
    return (
        /\b(calendar|schedule|agenda|meetings?|events?|appointments?)\b/.test(n) &&
        /\b(what|show|list|my|today|tomorrow|this week|upcoming|next|do i have|any)\b/.test(n) &&
        !isScheduleRequest(n)
    );
}

async function answerCalendar(): Promise<ChatSkillResult> {
    const { events, connected, error } = await fetchCalendarEvents();
    if (!connected) {
        return {
            reply: error ?? 'Google Calendar is not connected. Connect it in the Calendar tab to see your events.',
            source: 'skill-calendar',
        };
    }
    if (!events.length) {
        return { reply: 'You have no upcoming events in the next 30 days.', source: 'skill-calendar' };
    }
    const lines = events.slice(0, 8).map((e) => {
        const when = e.start ? new Date(e.start).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) : 'TBD';
        return `• **${e.summary}** — ${when}`;
    });
    return {
        reply: `Your next ${Math.min(events.length, 8)} event(s):\n${lines.join('\n')}`,
        source: 'skill-calendar',
    };
}

/* ------------------------------------------------------------------ *
 * Entry point — tried before the AI/key path in /api/chat.
 * ------------------------------------------------------------------ */

export async function tryChatSkill(
    message: string,
    personaId?: PersonaId,
): Promise<ChatSkillResult | null> {
    const n = normalize(message);

    if (isScheduleRequest(n)) return scheduleMeeting(message);

    const mailbox = isMailboxQuery(n);
    if (mailbox) return answerMailbox(mailbox, personaId);

    if (isCalendarQuery(n)) return answerCalendar();

    return null;
}
