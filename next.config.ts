import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    serverExternalPackages: ['pg', 'better-sqlite3', 'corsair', '@corsair-dev/gmail', '@corsair-dev/googlecalendar'],
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'images.unsplash.com',
                pathname: '/**',
            },
            {
                protocol: 'https',
                hostname: 'plus.unsplash.com',
                pathname: '/**',
            },
        ],
    },
};

export default nextConfig;

import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';

void initOpenNextCloudflareForDev();
