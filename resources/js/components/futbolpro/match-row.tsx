import { TeamCrest } from '@/components/futbolpro/team-crest';
import { cn } from '@/lib/utils';
import { Link, router } from '@inertiajs/react';
import { MapPin, PencilLine, Trash2 } from 'lucide-react';

interface MatchRowProps {
    home: { name: string; initials?: string; color?: string | null };
    away: { name: string; initials?: string; color?: string | null };
    homeScore: number | null;
    awayScore: number | null;
    isPlayed: boolean;
    status?: 'scheduled' | 'played' | 'cancelled';
    extraTime?: boolean;
    scheduledAt?: string | null;
    venue?: string | null;
    editHref?: string;
    deleteHref?: string;
}

function initialsOf(name: string) {
    return name
        .split(/\s+/)
        .slice(0, 3)
        .map((word) => word[0])
        .join('')
        .toUpperCase();
}

/**
 * Un partido del calendario. El marcador ocupa el centro, como en el tablero
 * del estadio; si aún no se juega, en su lugar va la hora.
 */
export function MatchRow({ home, away, homeScore, awayScore, isPlayed, status, extraTime, scheduledAt, venue, editHref, deleteHref }: MatchRowProps) {
    const cancelled = status === 'cancelled';
    const homeWon = isPlayed && (homeScore ?? 0) > (awayScore ?? 0);
    const awayWon = isPlayed && (awayScore ?? 0) > (homeScore ?? 0);

    return (
        <div
            className={cn(
                'bg-card border-border grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-md border px-3 py-2.5 sm:gap-4 sm:px-4',
                cancelled && 'opacity-60',
            )}
        >
            <div className="flex min-w-0 items-center justify-end gap-2 text-right">
                <span className={cn('truncate text-sm', homeWon ? 'font-semibold' : 'font-medium')}>{home.name}</span>
                <TeamCrest initials={home.initials ?? initialsOf(home.name)} color={home.color} size="sm" />
            </div>

            <div className="flex flex-col items-center">
                {isPlayed ? (
                    <span className="font-display bg-pitch tabular flex items-center gap-1.5 rounded px-2.5 py-1 text-lg leading-none font-bold text-white">
                        <span>{homeScore}</span>
                        <span className="text-white/40">:</span>
                        <span>{awayScore}</span>
                    </span>
                ) : (
                    <span
                        className={cn(
                            'font-display rounded px-2 py-1 text-xs leading-none font-semibold tracking-wide uppercase',
                            cancelled ? 'bg-destructive/10 text-destructive' : 'bg-secondary text-secondary-foreground',
                        )}
                    >
                        {cancelled ? 'Suspendido' : (scheduledAt?.split(' ')[1] ?? 'Por jugar')}
                    </span>
                )}
                {scheduledAt && <span className="text-muted-foreground mt-1 text-[11px]">{scheduledAt.split(' ')[0]}</span>}
                {isPlayed && extraTime && <span className="text-primary mt-1 text-[10px] font-semibold uppercase">Tiempo extra</span>}
            </div>

            <div className="flex min-w-0 items-center gap-2">
                <TeamCrest initials={away.initials ?? initialsOf(away.name)} color={away.color} size="sm" />
                <span className={cn('truncate text-sm', awayWon ? 'font-semibold' : 'font-medium')}>{away.name}</span>
            </div>

            {(venue || editHref || deleteHref) && (
                <div className="text-muted-foreground col-span-3 flex items-center justify-between gap-2 text-[11px]">
                    <span className="flex min-w-0 items-center gap-1">
                        {venue && (
                            <>
                                <MapPin className="size-3 shrink-0" aria-hidden />
                                <span className="truncate">{venue}</span>
                            </>
                        )}
                    </span>
                    <span className="flex items-center gap-3">
                    {editHref && (
                        <Link
                            href={editHref}
                            className="text-primary hover:text-primary/80 focus-visible:ring-ring flex shrink-0 items-center gap-1 rounded font-medium focus-visible:ring-2 focus-visible:outline-none"
                        >
                            <PencilLine className="size-3" aria-hidden />
                            {isPlayed ? 'Corregir resultado' : 'Registrar resultado'}
                        </Link>
                    )}
                    {deleteHref && (
                        <button
                            type="button"
                            onClick={() => {
                                const warning = isPlayed
                                    ? '¿Eliminar este partido jugado? También se eliminarán su resultado y sus eventos.'
                                    : '¿Eliminar este partido del calendario?';
                                if (confirm(warning)) router.delete(deleteHref, { preserveScroll: true });
                            }}
                            className="text-destructive hover:text-destructive/80 focus-visible:ring-ring flex shrink-0 items-center gap-1 rounded font-medium focus-visible:ring-2 focus-visible:outline-none"
                        >
                            <Trash2 className="size-3" aria-hidden />
                            Eliminar
                        </button>
                    )}
                    </span>
                </div>
            )}
        </div>
    );
}
