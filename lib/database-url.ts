/** Postgres URL for local dev (.env) or Cloudflare Hyperdrive binding in production. */
export function getDatabaseConnectionString(): string {
    // Prefer Hyperdrive on Workers — direct Supabase URLs are slow and can exceed CPU limits.
    try {
        const { getCloudflareContext } = require('@opennextjs/cloudflare') as {
            getCloudflareContext: () => { env: { HYPERDRIVE?: { connectionString: string } } };
        };
        const hyperdrive = getCloudflareContext().env.HYPERDRIVE?.connectionString;
        if (hyperdrive) return hyperdrive;
    } catch {
        // Not running inside the Cloudflare Workers runtime (e.g. plain next dev).
    }

    const direct = process.env.DATABASE_URL?.trim();
    if (direct) return direct;

    throw new Error('DATABASE_URL is required (or configure a HYPERDRIVE binding on Cloudflare).');
}
