import { type LucideIcon } from 'lucide-react';

interface EmptyStateProps {
    icon?: LucideIcon;
    title: string;
    description: string;
    action?: React.ReactNode;
}

/**
 * Pantalla vacía: dice qué falta y cuál es el siguiente paso.
 */
export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
    return (
        <div className="border-border flex flex-col items-center gap-3 rounded-md border border-dashed px-6 py-12 text-center">
            {Icon && <Icon className="text-muted-foreground/70 size-8" aria-hidden />}
            <div>
                <p className="font-display text-lg font-semibold tracking-wide uppercase">{title}</p>
                <p className="text-muted-foreground mx-auto mt-1 max-w-md text-sm">{description}</p>
            </div>
            {action}
        </div>
    );
}
