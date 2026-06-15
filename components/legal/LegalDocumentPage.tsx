import Link from 'next/link';
import type { LegalDocument } from '@/lib/legal';
import { LEGAL_CONTACT_EMAIL } from '@/lib/legal';
import { copy } from '@/lib/copy';
import { CursorLogo } from '@/components/ui/CursorLogo';

type Props = {
    document: LegalDocument;
    peer?: { href: string; label: string };
};

export function LegalDocumentPage({ document, peer }: Props) {
    return (
        <div className="ms-legal-page">
            <header className="ms-legal-header">
                <div className="ms-container ms-legal-header-inner">
                    <Link href="/" className="ms-legal-brand" aria-label={`${copy.brand.name} home`}>
                        <CursorLogo size="sm" />
                        <span>{copy.brand.name}</span>
                    </Link>
                    <nav className="ms-legal-nav" aria-label="Legal">
                        <Link href="/privacy">Privacy Policy</Link>
                        <Link href="/terms">Terms of Service</Link>
                        {peer ? <Link href={peer.href}>{peer.label}</Link> : null}
                    </nav>
                </div>
            </header>

            <main className="ms-container ms-legal-main">
                <div className="ms-legal-intro">
                    <p className="ms-legal-eyebrow">Legal</p>
                    <h1>{document.title}</h1>
                    <p className="ms-legal-lead">{document.description}</p>
                    <p className="ms-legal-updated">Last updated: {document.lastUpdated}</p>
                </div>

                <article className="ms-legal-body">
                    {document.sections.map((section) => (
                        <section key={section.id} id={section.id} className="ms-legal-section">
                            <h2>{section.title}</h2>
                            {section.paragraphs.map((paragraph) => (
                                <p key={paragraph.slice(0, 48)}>{paragraph}</p>
                            ))}
                            {section.bullets?.length ? (
                                <ul>
                                    {section.bullets.map((item) => (
                                        <li key={item.slice(0, 48)}>{item}</li>
                                    ))}
                                </ul>
                            ) : null}
                        </section>
                    ))}
                </article>
            </main>

            <footer className="ms-legal-footer">
                <div className="ms-container ms-legal-footer-inner">
                    <p>© {new Date().getFullYear()} {copy.brand.name}</p>
                    <div className="ms-legal-footer-links">
                        <Link href="/privacy">Privacy Policy</Link>
                        <Link href="/terms">Terms of Service</Link>
                        <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>
                    </div>
                </div>
            </footer>
        </div>
    );
}
