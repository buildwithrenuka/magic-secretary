type HeaderPart = { name?: string; value?: string };
type MessagePart = {
    mimeType?: string;
    body?: { data?: string };
    parts?: MessagePart[];
    headers?: HeaderPart[];
};

export type GmailMessageLike = {
    id?: string;
    threadId?: string;
    labelIds?: string[];
    snippet?: string;
    internalDate?: string;
    subject?: string;
    body?: string;
    from?: string;
    to?: string;
    payload?: MessagePart;
};

function decodeBase64Url(data: string): string {
    const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
    return Buffer.from(normalized, 'base64').toString('utf-8');
}

function getHeader(headers: HeaderPart[] | undefined, name: string): string {
    return headers?.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value ?? '';
}

function extractBody(part?: MessagePart): string {
    if (!part) return '';
    if (part.body?.data) {
        return decodeBase64Url(part.body.data);
    }
    if (part.parts?.length) {
        const plain = part.parts.find((p) => p.mimeType === 'text/plain');
        if (plain) return extractBody(plain);
        const html = part.parts.find((p) => p.mimeType === 'text/html');
        if (html) return extractBody(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        return part.parts.map(extractBody).join('\n').trim();
    }
    return '';
}

export function parseEmailAddress(raw: string): { name: string; email: string } {
    const match = raw.match(/^(?:"?([^"]*)"?\s)?<?([^>]+@[^>]+)>?$/);
    if (match) {
        return { name: (match[1] || match[2]).trim(), email: match[2].trim() };
    }
    return { name: raw, email: raw };
}

export function normalizeGmailMessage(msg: GmailMessageLike) {
    const headers = msg.payload?.headers;
    const subject = msg.subject ?? getHeader(headers, 'Subject') ?? '(No subject)';
    const fromRaw = msg.from ?? getHeader(headers, 'From') ?? 'Unknown';
    const to = msg.to ?? getHeader(headers, 'To') ?? '';
    const body = msg.body ?? extractBody(msg.payload) ?? msg.snippet ?? '';
    const { name, email } = parseEmailAddress(fromRaw);
    const date = msg.internalDate
        ? new Date(Number(msg.internalDate)).toISOString()
        : new Date().toISOString();

    return {
        id: msg.id ?? '',
        threadId: msg.threadId,
        subject,
        from: name,
        fromEmail: email,
        to,
        snippet: msg.snippet ?? body.slice(0, 120),
        body,
        date,
        isUnread: msg.labelIds?.includes('UNREAD') ?? false,
        labelIds: msg.labelIds,
    };
}

export function getInitials(name: string): string {
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return (name.slice(0, 2) || '?').toUpperCase();
}

export function buildRawEmail(params: {
    to: string;
    subject: string;
    body: string;
    inReplyTo?: string;
    references?: string;
}): string {
    const lines = [
        `To: ${params.to}`,
        `Subject: ${params.subject}`,
        'Content-Type: text/plain; charset=utf-8',
        'MIME-Version: 1.0',
    ];
    if (params.inReplyTo) lines.push(`In-Reply-To: ${params.inReplyTo}`);
    if (params.references) lines.push(`References: ${params.references}`);
    lines.push('', params.body);
    return Buffer.from(lines.join('\r\n')).toString('base64url');
}

export function formatRelativeDate(iso: string): string {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
