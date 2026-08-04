import { FlashMessage } from '@/components/futbolpro/flash-message';
import { FixtureGeneratorDialog } from '@/components/futbolpro/fixture-generator-dialog';
import { PageHeading } from '@/components/futbolpro/page-heading';
import { StandingsTable } from '@/components/futbolpro/standings-table';
import { StatTile } from '@/components/futbolpro/stat-tile';
import { TeamCrest } from '@/components/futbolpro/team-crest';
import { TournamentTabs } from '@/components/futbolpro/tournament-tabs';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type SharedData, type StandingRow, type TeamSummary, type Tournament, type TournamentSummary } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { CalendarDays, Goal, MapPin, ShieldHalf, Users } from 'lucide-react';
import { useState } from 'react';

interface ShowTournamentProps {
    tournament: Tournament;
    teams: TeamSummary[];
    standings: StandingRow[];
    summary: TournamentSummary;
    upcoming: { id: number; round: number; home: string; away: string; scheduled_at: string | null; venue: string | null }[];
}

export default function ShowTournament({ tournament, teams, standings, summary, upcoming }: ShowTournamentProps) {
    const { auth } = usePage<SharedData>().props;
    const [fixtureOpen, setFixtureOpen] = useState(false);

    const undoFixture = () => {
        if (confirm('¿Deshacer el calendario? Se eliminarán todos los partidos y resultados registrados.')) {
            router.delete(route('tournaments.fixture.destroy', tournament.id), { preserveScroll: true });
        }
    };

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Torneos', href: '/torneos' },
        { title: tournament.name, href: route('tournaments.show', tournament.id) },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={tournament.name} />

            <div className="flex flex-col gap-6 p-4">
                <FlashMessage />

                <PageHeading
                    eyebrow={tournament.status_label}
                    title={tournament.name}
                    description={tournament.description ?? undefined}
                    actions={
                        <>
                            <Button variant="outline" asChild>
                                <Link href={route('public.tournament', tournament.slug)}>Ver página pública</Link>
                            </Button>
                            {auth.is_admin && (
                                <>
                                    <Button variant="outline" asChild>
                                        <Link href={route('tournaments.edit', tournament.id)}>Editar</Link>
                                    </Button>
                                    {tournament.has_fixture && (
                                        <Button variant="destructive" onClick={undoFixture}>
                                            Deshacer calendario
                                        </Button>
                                    )}
                                    <Button onClick={() => setFixtureOpen(true)} disabled={teams.length < 2}>
                                        {tournament.has_fixture ? 'Regenerar calendario' : 'Generar calendario'}
                                    </Button>
                                </>
                            )}
                        </>
                    }
                />

                <TournamentTabs tournamentId={tournament.id} />

                <FixtureGeneratorDialog tournament={tournament} teams={teams} open={fixtureOpen} onOpenChange={setFixtureOpen} />

                {teams.length < 2 && auth.is_admin && (
                    <p className="border-card-yellow/40 bg-card-yellow/10 rounded-md border px-3 py-2 text-sm">
                        Registra al menos dos equipos para poder generar el calendario.{' '}
                        <Link href={route('tournaments.teams.index', tournament.id)} className="font-medium underline">
                            Ir a equipos
                        </Link>
                    </p>
                )}

                <dl className="text-muted-foreground flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                    <div className="flex items-center gap-1.5">
                        <CalendarDays className="size-4" aria-hidden />
                        <dt className="sr-only">Fechas</dt>
                        <dd>
                            {tournament.start_date}
                            {tournament.end_date && ` — ${tournament.end_date}`}
                        </dd>
                    </div>
                    {tournament.location && (
                        <div className="flex items-center gap-1.5">
                            <MapPin className="size-4" aria-hidden />
                            <dt className="sr-only">Sede</dt>
                            <dd>{tournament.location}</dd>
                        </div>
                    )}
                    <div>
                        <dt className="sr-only">Puntuación</dt>
                        <dd>
                            {tournament.points_win} pts victoria · {tournament.points_draw} empate · {tournament.points_loss} derrota
                        </dd>
                    </div>
                    <div>
                        <dt className="sr-only">Formato</dt>
                        <dd>{tournament.legs === 2 ? 'Ida y vuelta' : 'Una vuelta'}</dd>
                    </div>
                </dl>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <StatTile label="Equipos" value={summary.teams} icon={ShieldHalf} />
                    <StatTile label="Jugadores" value={summary.players} icon={Users} />
                    <StatTile
                        label="Partidos"
                        value={`${summary.matches_played}/${summary.matches_total}`}
                        hint={`${summary.rounds} jornadas`}
                        icon={CalendarDays}
                    />
                    <StatTile label="Goles" value={summary.goals} hint={`${summary.goals_average} por partido`} icon={Goal} />
                </div>

                <section className="flex flex-col gap-3">
                    <h2 className="font-display text-lg font-bold tracking-wide uppercase">Tabla de posiciones</h2>
                    <StandingsTable rows={standings} />
                </section>

                <div className="grid gap-4 lg:grid-cols-2">
                    <section className="bg-card border-border rounded-md border">
                        <header className="border-border flex items-center justify-between border-b px-4 py-3">
                            <h2 className="font-display text-sm font-semibold tracking-[0.12em] uppercase">Próximos partidos</h2>
                            <Link href={route('tournaments.matches.index', tournament.id)} className="text-primary text-xs font-medium">
                                Ver calendario
                            </Link>
                        </header>
                        <ul className="divide-border divide-y">
                            {upcoming.length === 0 && (
                                <li className="text-muted-foreground px-4 py-6 text-center text-sm">
                                    {tournament.has_fixture ? 'Todos los partidos ya se jugaron.' : 'Genera el calendario para ver los partidos.'}
                                </li>
                            )}
                            {upcoming.map((match) => (
                                <li key={match.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                                    <div className="min-w-0">
                                        <p className="truncate font-medium">
                                            {match.home} <span className="text-muted-foreground font-normal">vs</span> {match.away}
                                        </p>
                                        <p className="text-muted-foreground text-xs">
                                            Jornada {match.round} · {match.scheduled_at}
                                        </p>
                                    </div>
                                    {auth.is_admin && (
                                        <button
                                            type="button"
                                            onClick={() => router.get(route('tournaments.matches.edit', [tournament.id, match.id]))}
                                            className="text-primary hover:text-primary/80 shrink-0 text-xs font-medium"
                                        >
                                            Registrar
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="bg-card border-border rounded-md border">
                        <header className="border-border flex items-center justify-between border-b px-4 py-3">
                            <h2 className="font-display text-sm font-semibold tracking-[0.12em] uppercase">Equipos</h2>
                            <Link href={route('tournaments.teams.index', tournament.id)} className="text-primary text-xs font-medium">
                                Gestionar
                            </Link>
                        </header>
                        <ul className="divide-border divide-y">
                            {teams.length === 0 && <li className="text-muted-foreground px-4 py-6 text-center text-sm">Sin equipos todavía.</li>}
                            {teams.map((team) => (
                                <li key={team.id} className="flex items-center gap-3 px-4 py-2.5">
                                    <TeamCrest initials={team.initials} color={team.color} size="sm" />
                                    <Link
                                        href={route('tournaments.teams.show', [tournament.id, team.id])}
                                        className="flex-1 truncate text-sm font-medium hover:underline"
                                    >
                                        {team.name}
                                    </Link>
                                    <span className="text-muted-foreground text-xs">{team.players_count} jugadores</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
