/** Legal copy for Google OAuth verification and public policy pages. */

export const LEGAL_CONTACT_EMAIL = 'hello@magicsecretary.online';

export type LegalSection = {
    id: string;
    title: string;
    paragraphs: string[];
    bullets?: string[];
};

export type LegalDocument = {
    title: string;
    description: string;
    lastUpdated: string;
    sections: LegalSection[];
};

const PRODUCT = 'Magic Secretary';

export const privacyPolicy: LegalDocument = {
    title: 'Privacy Policy',
    description: `How ${PRODUCT} collects, uses, and protects your information — including data accessed through Google APIs.`,
    lastUpdated: 'June 15, 2026',
    sections: [
        {
            id: 'introduction',
            title: 'Introduction',
            paragraphs: [
                `${PRODUCT} ("we", "us", or "our") provides an escalation-aware inbox and calendar assistant. This Privacy Policy explains what information we collect when you use our website and application, how we use it, and the choices you have.`,
                'By signing in with Google or otherwise using the service, you agree to this Privacy Policy. If you do not agree, please do not use the service.',
            ],
        },
        {
            id: 'information-we-collect',
            title: 'Information we collect',
            paragraphs: ['We collect the following categories of information:'],
            bullets: [
                'Google account information — such as your name and email address — when you authenticate with Google OAuth.',
                'Gmail data — including message metadata, subjects, senders, snippets, and message bodies — when you connect Gmail. We use this to prioritize threads, draft replies, send out-of-office responses, and surface inbox actions you request.',
                'Google Calendar data — including event titles, times, attendees, and descriptions — when you connect Google Calendar. We use this to show your schedule and help with scheduling-related actions in the product.',
                'Product settings — such as urgency rules, persona preferences, out-of-office settings, and optional AI provider keys you choose to store.',
                'Usage and analytics — such as page views, feature usage, and connection events — to operate and improve the service.',
                'Payment information — billing is processed by Razorpay. We receive order identifiers and payment status, not full card numbers.',
                'SMS delivery data — if you enable P1 SMS alerts, we process your phone number and alert content through Twilio.',
            ],
        },
        {
            id: 'google-user-data',
            title: 'How we use Google user data',
            paragraphs: [
                'We access Google user data only to provide and improve user-facing features that you request, such as inbox triage, draft replies, calendar visibility, reminders, and notifications.',
                `${PRODUCT}'s use of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements.`,
                'We do not use Google user data for serving advertisements, including retargeting or personalized advertising.',
                'We do not sell Google user data.',
                'We do not allow humans to read your Gmail or Calendar content except: (a) when you ask us for support and explicitly authorize access for a specific issue; (b) when necessary for security, abuse prevention, or legal compliance; or (c) when the data has been aggregated and anonymized.',
            ],
        },
        {
            id: 'other-uses',
            title: 'How we use other information',
            paragraphs: ['Beyond Google user data, we use collected information to:'],
            bullets: [
                'Authenticate you and maintain your account session.',
                'Operate core product features you enable.',
                'Send transactional messages such as payment confirmations or critical SMS alerts you configure.',
                'Monitor reliability, diagnose errors, and prevent abuse.',
                'Comply with applicable law and enforce our Terms of Service.',
            ],
        },
        {
            id: 'sharing',
            title: 'When we share information',
            paragraphs: [
                'We do not sell your personal information. We share data only with service providers that help us run the product, and only as needed to perform their functions:',
            ],
            bullets: [
                'Cloudflare — application hosting and infrastructure.',
                'PostgreSQL database hosting — encrypted storage of account and product data.',
                'Twilio — SMS delivery when you enable phone alerts.',
                'Razorpay — payment processing for paid plans.',
                'OpenAI or another AI provider — only when you supply your own API key, or when server-configured AI is used for features you invoke (such as ambiguous urgency classification or assistant chat). Prompts are limited to what is required for the requested feature.',
                'We may also disclose information if required by law, to protect rights and safety, or in connection with a merger, acquisition, or asset sale with appropriate notice where required.',
            ],
        },
        {
            id: 'storage-security',
            title: 'Storage and security',
            paragraphs: [
                'Data is stored in encrypted databases. OAuth tokens and sensitive credentials are encrypted at the application layer.',
                'No method of transmission or storage is completely secure. We work to protect your information using reasonable administrative, technical, and organizational safeguards.',
            ],
        },
        {
            id: 'retention',
            title: 'Data retention and deletion',
            paragraphs: [
                'We retain your information while your account is active and as needed to provide the service, comply with legal obligations, resolve disputes, and enforce agreements.',
                'You may disconnect Google integrations at any time from within the product or by revoking access in your Google Account permissions page.',
                'To request deletion of your account and associated data, email us at the contact address below. We will process verified requests within a reasonable period, subject to legal retention requirements.',
            ],
        },
        {
            id: 'your-rights',
            title: 'Your choices and rights',
            paragraphs: ['Depending on where you live, you may have rights to access, correct, delete, or export personal information, or to object to certain processing. Contact us to exercise these rights.'],
            bullets: [
                'Revoke Google access: Google Account → Security → Third-party access.',
                'Disable optional features such as SMS alerts or stored AI keys in product settings.',
                'Request account deletion by emailing us.',
            ],
        },
        {
            id: 'children',
            title: 'Children',
            paragraphs: [
                'The service is not directed to children under 13 (or the minimum age required in your jurisdiction). We do not knowingly collect personal information from children.',
            ],
        },
        {
            id: 'changes',
            title: 'Changes to this policy',
            paragraphs: [
                'We may update this Privacy Policy from time to time. We will post the revised version on this page and update the "Last updated" date. Material changes may be communicated through the product or by email where appropriate.',
            ],
        },
        {
            id: 'contact',
            title: 'Contact us',
            paragraphs: [
                `Questions about this Privacy Policy or our use of Google user data? Email ${LEGAL_CONTACT_EMAIL}.`,
            ],
        },
    ],
};

export const termsOfService: LegalDocument = {
    title: 'Terms of Service',
    description: `Terms governing your use of ${PRODUCT}.`,
    lastUpdated: 'June 15, 2026',
    sections: [
        {
            id: 'agreement',
            title: 'Agreement',
            paragraphs: [
                `These Terms of Service ("Terms") govern your access to and use of ${PRODUCT}, operated by the team behind ${PRODUCT} ("we", "us", or "our").`,
                'By creating an account, connecting Google services, or using the website or application, you agree to these Terms and our Privacy Policy.',
            ],
        },
        {
            id: 'service',
            title: 'The service',
            paragraphs: [
                `${PRODUCT} helps you prioritize email, draft replies, manage calendar-related workflows, and receive alerts for critical messages. Features may change over time as we improve the product.`,
                'We may offer free, trial, and paid plans. Feature availability may vary by plan.',
            ],
        },
        {
            id: 'eligibility',
            title: 'Eligibility',
            paragraphs: [
                'You must be at least 18 years old (or the age of majority in your jurisdiction) and able to form a binding contract to use the service.',
                'You are responsible for ensuring that your use complies with laws applicable to you and any policies of your employer or organization.',
            ],
        },
        {
            id: 'google-connection',
            title: 'Google account connection',
            paragraphs: [
                'Certain features require you to connect a Google account and grant OAuth permissions for Gmail and/or Google Calendar.',
                'You represent that you have the right to connect the Google account you use and that doing so does not violate any agreement or policy that applies to you.',
                'You may disconnect integrations at any time. Some features will stop working when access is revoked.',
            ],
        },
        {
            id: 'your-responsibilities',
            title: 'Your responsibilities',
            paragraphs: ['You agree to:'],
            bullets: [
                'Provide accurate information and keep your account secure.',
                'Review AI-generated drafts and automated actions before sending or relying on them.',
                'Use the service only for lawful purposes and in compliance with these Terms.',
                'Not misuse the service to send spam, harass others, infringe intellectual property, or attempt unauthorized access.',
            ],
        },
        {
            id: 'ai-and-automation',
            title: 'AI and automation',
            paragraphs: [
                'The product may use rules, heuristics, and optional AI models to classify urgency, suggest replies, or assist with scheduling. Outputs may be inaccurate or incomplete.',
                'You remain responsible for communications sent from your accounts and for decisions made using the service. The service is an assistant, not a substitute for professional, legal, financial, or medical advice.',
            ],
        },
        {
            id: 'payments',
            title: 'Payments and subscriptions',
            paragraphs: [
                'Paid plans are billed through Razorpay or other payment processors we designate. Prices and plan details are shown at checkout.',
                'Except where required by law, fees are non-refundable once a billing period has started. We may change pricing with reasonable notice for future billing cycles.',
            ],
        },
        {
            id: 'intellectual-property',
            title: 'Intellectual property',
            paragraphs: [
                'We own the service, branding, software, and documentation. You retain ownership of your content. You grant us a limited license to process your content solely to provide and improve the service as described in our Privacy Policy.',
            ],
        },
        {
            id: 'disclaimers',
            title: 'Disclaimers',
            paragraphs: [
                'THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, WHETHER EXPRESS OR IMPLIED, INCLUDING IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.',
                'We do not warrant that the service will be uninterrupted, error-free, or that messages will always be classified correctly.',
            ],
        },
        {
            id: 'liability',
            title: 'Limitation of liability',
            paragraphs: [
                'TO THE MAXIMUM EXTENT PERMITTED BY LAW, WE WILL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS, DATA, OR GOODWILL, ARISING FROM YOUR USE OF THE SERVICE.',
                'Our total liability for any claim relating to the service is limited to the greater of (a) the amount you paid us in the twelve months before the claim or (b) one hundred U.S. dollars (USD $100).',
            ],
        },
        {
            id: 'termination',
            title: 'Suspension and termination',
            paragraphs: [
                'You may stop using the service at any time. We may suspend or terminate access if you violate these Terms, create risk for us or other users, or where required by law.',
                'Sections that by their nature should survive termination — including disclaimers, limitation of liability, and governing law — will survive.',
            ],
        },
        {
            id: 'changes',
            title: 'Changes to these Terms',
            paragraphs: [
                'We may modify these Terms from time to time. Continued use after the effective date of updated Terms constitutes acceptance. If you do not agree, you must stop using the service.',
            ],
        },
        {
            id: 'governing-law',
            title: 'Governing law',
            paragraphs: [
                'These Terms are governed by the laws of India, without regard to conflict-of-law principles, except where mandatory consumer protection laws in your country provide otherwise.',
            ],
        },
        {
            id: 'contact',
            title: 'Contact',
            paragraphs: [
                `Questions about these Terms? Email ${LEGAL_CONTACT_EMAIL}.`,
            ],
        },
    ],
};
