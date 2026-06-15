import { NextRequest, NextResponse } from 'next/server';
import { fetchEmails } from '@/lib/gmail-service';
import { trackUsageEvent } from '@/lib/analytics';
import { processInboxUrgency } from '@/lib/urgency-actions';
import { getUrgencySettings, isOooActive, saveUrgencySettings, getAwayModeStatus, isAwayModeToggleOn, patchFromAwayMode } from '@/lib/urgency-settings';
import { isSmsConfigured } from '@/lib/sms-service';

export async function GET() {
    try {
        const settings = await getUrgencySettings();
        const smsConfigured = isSmsConfigured();
        return NextResponse.json({
            settings,
            smsConfigured,
            awayMode: isAwayModeToggleOn(settings),
            awayModeStatus: getAwayModeStatus(settings, smsConfigured),
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to load settings';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

export async function PATCH(req: NextRequest) {
    try {
        const body = await req.json();
        const before = await getUrgencySettings();

        let patch: Parameters<typeof saveUrgencySettings>[0] = {
            oooEnabled: body.oooEnabled,
            oooMessage: body.oooMessage,
            oooUntil: body.oooUntil,
            smsEnabled: body.smsEnabled,
            smsPhone: body.smsPhone,
            smsOnP1: body.smsOnP1,
        };

        if (body.awayMode !== undefined) {
            patch = { ...patch, ...patchFromAwayMode(Boolean(body.awayMode), before) };
        }

        const settings = await saveUrgencySettings(patch);
        const smsConfigured = isSmsConfigured();

        if (body.awayMode === true) {
            await trackUsageEvent({ event: 'away_mode_on', path: '/api/settings/urgency' }).catch(
                () => undefined,
            );
        } else if (body.awayMode === false) {
            await trackUsageEvent({ event: 'away_mode_off', path: '/api/settings/urgency' }).catch(
                () => undefined,
            );
        }

        const oooTurnedOn = settings.oooEnabled && !before.oooEnabled;
        const awayTurnedOn = body.awayMode === true && !isAwayModeToggleOn(before);
        const smsTurnedOn =
            settings.smsEnabled &&
            settings.smsOnP1 &&
            settings.smsPhone.trim() &&
            (!before.smsEnabled || !before.smsPhone.trim());

        let urgency;
        const shouldProcessInbox =
            isOooActive(settings) &&
            (oooTurnedOn || awayTurnedOn || smsTurnedOn || body.processOoo || body.processSms);

        if (shouldProcessInbox) {
            const { emails } = await fetchEmails({
                maxResults: 30,
                demo: body.demo === true,
                personaId: body.persona === 'all' ? 'all' : undefined,
            });
            const result = await processInboxUrgency(emails);
            if (result.oooSent || result.smsSent || result.errors.length) urgency = result;
        }

        return NextResponse.json({
            settings,
            smsConfigured,
            awayMode: isAwayModeToggleOn(settings),
            awayModeStatus: getAwayModeStatus(settings, smsConfigured),
            urgency,
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to save settings';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
