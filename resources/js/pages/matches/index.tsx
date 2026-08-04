import { EmptyState } from '@/components/futbolpro/empty-state';
import { FlashMessage } from '@/components/futbolpro/flash-message';
import { FixtureGeneratorDialog } from '@/components/futbolpro/fixture-generator-dialog';
import { MatchRow } from '@/components/futbolpro/match-row';
import { PageHeading } from '@/components/futbolpro/page-heading';
import { TournamentTabs } from '@/components/futbolpro/tournament-tabs';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type RoundGroup, type SharedData } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import { CalendarDays } from 'lucide-react';
import { useState } from 'react';

interface MatchesIndexProps {
    tournament: { id: number; name: string; status: string; has_fixture: boolean; teams_count: number; start_date: string | null; legs: number; location: string | null };
    teams: { id: number; name: string }[];
    rounds: RoundGroup[];
}

export default function MatchesIndex({ tournament, rounds, teams }: MatchesIndexProps) {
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
        { title: 'Calendario', href: route('tournaments.matches.index', tournament.id) },
    ];

    const totalMatches = rounds.reduce((total, round) => total + round.matches.length, 0);
    const playedMatches = rounds.reduce((total, round) => total + round.matches.filter((match) => match.is_played).length, 0);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Calendario · ${tournament.name}`} />

            <div className="flex flex-col gap-6 p-4">
                <FlashMessage />

                <PageHeading
                    eyebrow={tournament.name}
                    title="Calendario"
                    description={
                        tournament.has_fixture
                            ? `${rounds.length} jornadas · ${playedMatches} de ${totalMatches} partidos jugados`
                            : 'El calendario se genera automáticamente en formato todos contra todos.'
                    }
                    actions={
                        auth.is_admin && (
                            <div className="flex flex-wrap gap-2">
                                {tournament.has_fixture && (
                                    <Button variant="destructive" onClick={undoFixture}>
                                        Deshacer calendario
                                    </Button>
                                )}
                                <Button onClick={() => setFixtureOpen(true)} disabled={tournament.teams_count < 2}>
                                    {tournament.has_fixture ? 'Regenerar calendario' : 'Generar calendario'}
                                </Button>
                            </div>
                        )
                    }
                />

                <TournamentTabs tournamentId={tournament.id} />

                <FixtureGeneratorDialog tournament={tournament} teams={teams} open={fixtureOpen} onOpenChange={setFixtureOpen} />

                {rounds.length === 0 ? (
                    <EmptyState
                        icon={CalendarDays}
                        title="Sin calendario"
                        description={
                            tournament.teams_count < 2
                                ? 'Registra al menos dos equipos y luego genera el calendario.'
                                : 'Genera el calendario para crear los enfrentamientos de todas las jornadas.'
                        }
                        action={
                            auth.is_admin &&
                            tournament.teams_count >= 2 && (
                                <Button onClick={() => setFixtureOpen(true)}>
                                    Generar calendario
                                </Button>
                            )
                        }
                    />
                ) : (
                    <div className="flex flex-col gap-6">
                        {rounds.map((round) => {
                            const played = round.matches.filter((match) => match.is_played).length;

                            return (
                                <section key={round.round} className="flex flex-col gap-2">
                                    <header className="flex items-baseline gap-3">
                                        <h2 className="font-display text-lg font-bold tracking-wide uppercase">Jornada {round.round}</h2>
                                        <span className="text-muted-foreground text-xs">
                                            {played}/{round.matches.length} jugados
                                        </span>
                                    </header>

                                    <div className="flex flex-col gap-2">
                                        {round.matches.map((match) => (
                                            <MatchRow
                                                key={match.id}
                                                home={{
                                                    name: match.home_team.name,
                                                    initials: match.home_team.short_name ?? undefined,
                                                    color: match.home_team.color,
                                                }}
                                                away={{
                                                    name: match.away_team.name,
                                                    initials: match.away_team.short_name ?? undefined,
                                                    color: match.away_team.color,
                                                }}
                                                homeScore={match.home_score}
                                                awayScore={match.away_score}
                                                isPlayed={match.is_played}
                                                status={match.status}
                                                extraTime={match.extra_time}
                                                scheduledAt={match.scheduled_at}
                                                venue={match.venue}
                                                editHref={auth.is_admin ? route('tournaments.matches.edit', [tournament.id, match.id]) : undefined}
                                                deleteHref={auth.is_admin ? route('tournaments.matches.destroy', [tournament.id, match.id]) : undefined}
                                            />
                                        ))}
                                    </div>
                                </section>
                            );
                        })}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
