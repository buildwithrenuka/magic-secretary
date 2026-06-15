'use client';

type Props = {
    children: React.ReactNode;
};

/** Post-login shell — clean workspace surface (illustrations stay on landing only). */
export function AppShell({ children }: Props) {
    return (
        <div className="app-shell app-shell-workspace">
            <div className="app-top-glow" aria-hidden />
            <div className="app-shell-grain" aria-hidden />
            <div className="app-shell-content">{children}</div>
        </div>
    );
}
