type Props = {
    title?: string;
    children: React.ReactNode;
    className?: string;
};

export function PanelChrome({ title, children, className = '' }: Props) {
    return (
        <div className={`cursor-panel ms-panel-enter ms-hover-lift overflow-hidden flex flex-col ${className}`}>
            {title && (
                <div className="cursor-window-bar shrink-0">
                    <span className="cursor-window-dot cursor-window-dot-red" />
                    <span className="cursor-window-dot cursor-window-dot-amber" />
                    <span className="cursor-window-dot cursor-window-dot-green" />
                    <span className="cursor-window-title font-display">{title}</span>
                </div>
            )}
            {children}
        </div>
    );
}
