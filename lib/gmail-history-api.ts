type HistoryRecord = {
    messagesAdded?: Array<{ message?: { id?: string; labelIds?: string[] } }>;
};

type HistoryListResponse = {
    history?: HistoryRecord[];
    historyId?: string;
};

export async function listAddedMessageIds(
    accessToken: string,
    startHistoryId: string,
): Promise<{ messageIds: string[]; latestHistoryId?: string }> {
    const url = new URL('https://gmail.googleapis.com/gmail/v1/users/me/history');
    url.searchParams.set('startHistoryId', startHistoryId);
    url.searchParams.set('maxResults', '100');
    url.searchParams.set('historyTypes', 'messageAdded');

    const res = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (res.status === 404) {
        return { messageIds: [] };
    }

    if (!res.ok) {
        const text = await res.text();
        throw new Error(`Gmail history.list failed (${res.status}): ${text.slice(0, 200)}`);
    }

    const data = (await res.json()) as HistoryListResponse;
    const messageIds = new Set<string>();

    for (const record of data.history ?? []) {
        for (const added of record.messagesAdded ?? []) {
            if (added.message?.id) messageIds.add(added.message.id);
        }
    }

    return {
        messageIds: [...messageIds],
        latestHistoryId: data.historyId,
    };
}
