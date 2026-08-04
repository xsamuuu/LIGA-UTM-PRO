import { cn } from '@/lib/utils';
import { Link, usePage } from '@inertiajs/react';

interface TournamentTabsProps {
    tournamentId: number;
}

/**
 * Navegación entre las vistas de un mismo torneo.
 */
export function TournamentTabs({ tournamentId }: TournamentTabsProps) {
    const { url } = usePage();

    const tabs = [
        { title: 'Resumen', href: route('tournaments.show', tournamentId) },
        { title: 'Equipos', href: route('tournaments.teams.index', tournamentId) },
        { title: 'Calendario', href: route('tournaments.matches.index', tournamentId) },
        { title: 'Posiciones', href: route('tournaments.standings', tournamentId) },
        { title: 'Estadísticas', href: route('tournaments.statistics', tournamentId) },
        { title: 'Reporte', href: route('tournaments.report', tournamentId) },
    ];

    return (
        <nav className="border-border -mx-1 flex gap-1 overflow-x-auto border-b pb-px" aria-label="Secciones del torneo">
            {tabs.map((tab) => {
                const path = new URL(tab.href, window.location.origin).pathname;
                const isActive = url.split('?')[0] === path;

                return (
                    <Link
                        key={tab.title}
                        href={tab.href}
                        className={cn(
                            'relative shrink-0 rounded-t-md px-3 py-2 text-sm font-medium transition-colors',
                            isActive
                                ? 'text-foreground after:bg-primary after:absolute after:inset-x-2 after:-bottom-px after:h-[2px] after:content-[""]'
                                : 'text-muted-foreground hover:text-foreground hover:bg-accent/60',
                        )}
                        aria-current={isActive ? 'page' : undefined}
                    >
                        {tab.title}
                    </Link>
                );
            })}
        </nav>
    );
}
