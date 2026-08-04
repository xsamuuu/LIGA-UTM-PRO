import { cn } from '@/lib/utils';

interface TeamCrestProps {
    initials: string;
    color?: string | null;
    className?: string;
    size?: 'sm' | 'md' | 'lg';
}

const sizes = {
    sm: 'size-7 text-[11px]',
    md: 'size-10 text-sm',
    lg: 'size-14 text-lg',
};

/**
 * Escudo del equipo: iniciales sobre el color de la camiseta. Reemplaza a un
 * logo cuando el equipo no tiene imagen cargada.
 */
export function TeamCrest({ initials, color, className, size = 'md' }: TeamCrestProps) {
    return (
        <span
            className={cn(
                'font-display inline-flex shrink-0 items-center justify-center rounded-sm font-bold tracking-wide text-white shadow-sm',
                sizes[size],
                className,
            )}
            style={{ backgroundColor: color ?? 'var(--color-turf-deep)' }}
            aria-hidden
        >
            {initials}
        </span>
    );
}
