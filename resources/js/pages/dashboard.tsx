import { EmptyState } from '@/components/futbolpro/empty-state';
import { FlashMessage } from '@/components/futbolpro/flash-message';
import { PageHeading } from '@/components/futbolpro/page-heading';
import { StandingsTable } from '@/components/futbolpro/standings-table';
import { StatTile } from '@/components/futbolpro/stat-tile';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type SharedData, type StandingRow } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { CalendarDays, Goal, ShieldHalf, Trophy, Users } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Panel', href: '/dashboard' }];

interface DashboardProps {
    metrics: {
        tournaments: number;
        teams: number;
        players: number;
        matches_played: number;
        matches_pending: number;
    };
    active_tournament: {
        id: number;
        name: string;
        slug: string;
        status_label: string;
        teams_count: number;
        leaders: StandingRow[];
    } | null;
    recent_results: { id: number; tournament: string; home: string; away: string; score: string; date: string | null }[];
    next_matches: {
        id: number;
        tournament: string;
        tournament_id: number;
        home: string;
        away: string;
        round: number;
        date: string | null;
    }[];
}

export default function Dashboard({ metrics, active_tournament, recent_results, next_matches }: DashboardProps) {
    const { auth } = usePage<SharedData>().props;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Panel" />

            <div className="flex flex-col gap-6 p-4">
                <FlashMessage />

                <PageHeading
                    eyebrow={`Hola, ${auth.user.name.split(' ')[0]}`}
                    title="Panel de control"
                    description="Estado general de los torneos que administras."
                    actions={
                        auth.is_admin && (
                            <Button asChild>
                                <Link href={route('tournaments.create')}>Crear torneo</Link>
                            </Button>
                        )
                    }
                />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <StatTile label="Torneos" value={metrics.tournaments} icon={Trophy} />
                    <StatTile label="Equipos" value={metrics.teams} icon={ShieldHalf} />
                    <StatTile label="Jugadores" value={metrics.players} icon={Users} />
                    <StatTile label="Partidos jugados" value={metrics.matches_played} icon={Goal} />
                    <StatTile label="Por jugar" value={metrics.matches_pending} icon={CalendarDays} />
                </div>

                {active_tournament ? (
                    <section className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h2 className="font-display text-xl font-bold tracking-wide uppercase">{active_tournament.name}</h2>
                                <p className="text-muted-foreground text-sm">
                                    {active_tournament.status_label} · {active_tournament.teams_count} equipos
                                </p>
                            </div>
                            <Button variant="outline" size="sm" asChild>
                                <Link href={route('tournaments.show', active_tournament.id)}>Abrir torneo</Link>
                            </Button>
                        </div>
                        <StandingsTable rows={active_tournament.leaders} />
                    </section>
                ) : (
                    <EmptyState
                        icon={Trophy}
                        title="Todavía no hay torneos"
                        description="Crea el primer torneo, registra los equipos y FutbolPro arma el calendario por ti."
                        action={
                            auth.is_admin && (
                                <Button asChild>
                                    <Link href={route('tournaments.create')}>Crear torneo</Link>
                                </Button>
                            )
                        }
                    />
                )}

                <div className="grid gap-4 lg:grid-cols-2">
                    <section className="bg-card border-border rounded-md border">
                        <header className="border-border flex items-center justify-between border-b px-4 py-3">
                            <h2 className="font-display text-sm font-semibold tracking-[0.12em] uppercase">Últimos resultados</h2>
                        </header>
                        <ul className="divide-border divide-y">
                            {recent_results.length === 0 && (
                                <li className="text-muted-foreground px-4 py-6 text-center text-sm">Aún no se registran resultados.</li>
                            )}
                            {recent_results.map((result) => (
                                <li key={result.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                                    <span className="flex-1 truncate text-right font-medium">{result.home}</span>
                                    <span className="font-display bg-pitch tabular rounded px-2 py-0.5 text-sm font-bold text-white">
                                        {result.score}
                                    </span>
                                    <span className="flex-1 truncate font-medium">{result.away}</span>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="bg-card border-border rounded-md border">
                        <header className="border-border flex items-center justify-between border-b px-4 py-3">
                            <h2 className="font-display text-sm font-semibold tracking-[0.12em] uppercase">Próximos partidos</h2>
                        </header>
                        <ul className="divide-border divide-y">
                            {next_matches.length === 0 && (
                                <li className="text-muted-foreground px-4 py-6 text-center text-sm">No quedan partidos por jugar.</li>
                            )}
                            {next_matches.map((match) => (
                                <li key={match.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                                    <div className="min-w-0">
                                        <p className="truncate font-medium">
                                            {match.home} <span className="text-muted-foreground font-normal">vs</span> {match.away}
                                        </p>
                                        <p className="text-muted-foreground text-xs">
                                            Jornada {match.round} · {match.date}
                                        </p>
                                    </div>
                                    {auth.is_admin && (
                                        <Link
                                            href={route('tournaments.matches.edit', [match.tournament_id, match.id])}
                                            className="text-primary hover:text-primary/80 shrink-0 text-xs font-medium"
                                        >
                                            Registrar
                                        </Link>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
