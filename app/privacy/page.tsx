import type { Metadata } from 'next';
import { LegalDocumentPage } from '@/components/legal/LegalDocumentPage';
import { privacyPolicy } from '@/lib/legal';
import { appUrl } from '@/lib/url';

export const metadata: Metadata = {
    title: 'Privacy Policy — Magic Secretary',
    description: privacyPolicy.description,
    alternates: {
        canonical: appUrl('/privacy'),
    },
};

export default function PrivacyPage() {
    return (
        <LegalDocumentPage
            document={privacyPolicy}
            peer={{ href: '/terms', label: 'Terms of Service' }}
        />
    );
}
