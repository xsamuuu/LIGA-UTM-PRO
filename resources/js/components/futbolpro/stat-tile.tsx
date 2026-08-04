import { cn } from '@/lib/utils';
import { type LucideIcon } from 'lucide-react';

interface StatTileProps {
    label: string;
    value: string | number;
    hint?: string;
    icon?: LucideIcon;
    className?: string;
}

/**
 * Dato agregado del torneo. La cifra manda: condensada y grande, con la
 * etiqueta en minúsculas anchas debajo.
 */
export function StatTile({ label, value, hint, icon: Icon, className }: StatTileProps) {
    return (
        <div className={cn('bg-card border-border rounded-md border p-4', className)}>
            <div className="flex items-start justify-between gap-2">
                <p className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em] uppercase">{label}</p>
                {Icon && <Icon className="text-muted-foreground/60 size-4" aria-hidden />}
            </div>
            <p className="font-display tabular mt-2 text-3xl leading-none font-bold">{value}</p>
            {hint && <p className="text-muted-foreground mt-1 text-xs">{hint}</p>}
        </div>
    );
}
