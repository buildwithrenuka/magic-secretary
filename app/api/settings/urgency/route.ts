import { NextRequest, NextResponse } from 'next/server';
import { fetchEmails } from '@/lib/gmail-service';
import { trackUsageEvent } from '@/lib/analytics';
import { getUrgencySettings, isOooActive, saveUrgencySettings, getAwayModeStatus, isAwayModeToggleOn, patchFromAwayMode } from '@/lib/urgency-settings';
import { isSmsConfigured } from '@/lib/sms-service';
import { withTenantSession } from '@/lib/session';

export async function GET(req: NextRequest) {
    return withTenantSession(req, async () => {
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
    });
}

export async function PATCH(req: NextRequest) {
    return withTenantSession(req, async () => {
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
            // fetchEmails already runs the urgency pass (OOO + P1 SMS) internally and
            // returns the result. Re-running processInboxUrgency here doubled the work —
            // 30 emails' triage plus a second round of Twilio calls — which tripped the
            // Worker CPU limit (Error 1102). Use the urgency it already computed.
            const result = await fetchEmails({
                maxResults: 30,
                demo: body.demo === true,
                personaId: body.persona === 'all' ? 'all' : undefined,
            });
            if (result.urgency) urgency = result.urgency;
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
    });
}
