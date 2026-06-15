'use client';

export function ThinkingDots() {
    return (
        <div className="flex items-center gap-1.5 py-2">
            {[0, 1, 2].map((i) => (
                <span
                    key={i}
                    className="w-1.5 h-1.5 rounded-full bg-cursor-accent animate-thinking-dot"
                    style={{ animationDelay: `${i * 0.16}s` }}
                />
            ))}
            <span className="text-xs text-cursor-accent/70 ml-2 font-display italic">…</span>
        </div>
    );
}
