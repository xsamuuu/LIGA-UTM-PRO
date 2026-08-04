import { PageHeading } from '@/components/futbolpro/page-heading';
import { StatTile } from '@/components/futbolpro/stat-tile';
import { TeamCrest } from '@/components/futbolpro/team-crest';
import { TournamentTabs } from '@/components/futbolpro/tournament-tabs';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type DisciplineRow, type ScorerRow, type StandingRow, type TournamentSummary } from '@/types';
import { Head } from '@inertiajs/react';
import { Goal, Percent, ShieldCheck, Users } from 'lucide-react';

interface StatisticsIndexProps {
    tournament: { id: number; name: string; status_label: string };
    summary: TournamentSummary;
    scorers: ScorerRow[];
    discipline: DisciplineRow[];
    best_attack: StandingRow[];
    best_defense: StandingRow[];
}

export default function StatisticsIndex({ tournament, summary, scorers, discipline, best_attack, best_defense }: StatisticsIndexProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Torneos', href: '/torneos' },
        { title: tournament.name, href: route('tournaments.show', tournament.id) },
        { title: 'Estadísticas', href: route('tournaments.statistics', tournament.id) },
    ];

    const decided = summary.home_wins + summary.away_wins + summary.draws;
    const share = (value: number) => (decided > 0 ? Math.round((value / decided) * 100) : 0);

    const outcomes = [
        { label: 'Gana el local', value: summary.home_wins, color: 'var(--color-turf)' },
        { label: 'Empate', value: summary.draws, color: 'var(--color-card-yellow)' },
        { label: 'Gana el visitante', value: summary.away_wins, color: 'var(--color-chart-5)' },
    ];

    const maxGoals = Math.max(1, ...best_attack.map((row) => row.goals_for));
    const maxConceded = Math.max(1, ...best_defense.map((row) => row.goals_against));

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Estadísticas · ${tournament.name}`} />

            <div className="flex flex-col gap-6 p-4">
                <PageHeading eyebrow={tournament.name} title="Estadísticas" description="Rendimiento acumulado de los partidos ya jugados." />

                <TournamentTabs tournamentId={tournament.id} />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <StatTile label="Goles" value={summary.goals} hint={`${summary.goals_average} por partido`} icon={Goal} />
                    <StatTile label="Partidos jugados" value={`${summary.matches_played}/${summary.matches_total}`} icon={Percent} />
                    <StatTile
                        label="Porterías imbatidas"
                        value={summary.clean_sheets}
                        hint="Partidos con un equipo sin recibir goles"
                        icon={ShieldCheck}
                    />
                    <StatTile label="Jugadores inscritos" value={summary.players} icon={Users} />
                </div>

                <section className="bg-card border-border flex flex-col gap-3 rounded-md border p-5">
                    <h2 className="font-display text-base font-bold tracking-wide uppercase">Cómo terminan los partidos</h2>
                    {decided === 0 ? (
                        <p className="text-muted-foreground text-sm">Todavía no hay partidos jugados.</p>
                    ) : (
                        <ul className="flex flex-col gap-2.5">
                            {outcomes.map((outcome) => (
                                <li key={outcome.label} className="grid grid-cols-[9.5rem_1fr_3.5rem] items-center gap-3 text-sm">
                                    <span className="text-muted-foreground">{outcome.label}</span>
                                    <span className="bg-secondary h-2.5 overflow-hidden rounded-full">
                                        <span
                                            className="block h-full rounded-full"
                                            style={{ width: `${share(outcome.value)}%`, backgroundColor: outcome.color }}
                                        />
                                    </span>
                                    <span className="tabular text-right font-medium">
                                        {outcome.value} · {share(outcome.value)}%
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <div className="grid gap-4 lg:grid-cols-2">
                    <section className="bg-card border-border rounded-md border">
                        <header className="border-border border-b px-4 py-3">
                            <h2 className="font-display text-sm font-semibold tracking-[0.12em] uppercase">Goleadores</h2>
                        </header>
                        <ol className="divide-border divide-y">
                            {scorers.length === 0 && (
                                <li className="text-muted-foreground px-4 py-6 text-center text-sm">Sin goles registrados por jugador.</li>
                            )}
                            {scorers.map((scorer, index) => (
                                <li key={scorer.player_id} className="flex items-center gap-3 px-4 py-2.5">
                                    <span className="font-display tabular text-muted-foreground w-5 text-center text-lg font-bold">{index + 1}</span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium">{scorer.player}</p>
                                        <p className="text-muted-foreground truncate text-xs">
                                            #{scorer.jersey_number} · {scorer.team}
                                        </p>
                                    </div>
                                    <span className="font-display tabular text-xl font-bold">{scorer.total}</span>
                                </li>
                            ))}
                        </ol>
                    </section>

                    <section className="bg-card border-border rounded-md border">
                        <header className="border-border border-b px-4 py-3">
                            <h2 className="font-display text-sm font-semibold tracking-[0.12em] uppercase">Disciplina</h2>
                        </header>
                        <ul className="divide-border divide-y">
                            {discipline.length === 0 && (
                                <li className="text-muted-foreground px-4 py-6 text-center text-sm">Sin tarjetas registradas.</li>
                            )}
                            {discipline.map((row) => (
                                <li key={row.player_id} className="flex items-center gap-3 px-4 py-2.5">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium">{row.player}</p>
                                        <p className="text-muted-foreground truncate text-xs">{row.team}</p>
                                    </div>
                                    <span className="flex items-center gap-2">
                                        <span className="flex items-center gap-1">
                                            <span className="bg-card-yellow h-4 w-3 rounded-[1px]" aria-hidden />
                                            <span className="tabular text-sm font-medium">{row.yellow_cards}</span>
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <span className="bg-card-red h-4 w-3 rounded-[1px]" aria-hidden />
                                            <span className="tabular text-sm font-medium">{row.red_cards}</span>
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="bg-card border-border rounded-md border p-5">
                        <h2 className="font-display mb-3 text-sm font-semibold tracking-[0.12em] uppercase">Mejor ataque</h2>
                        <ul className="flex flex-col gap-2">
                            {best_attack.map((row) => (
                                <li key={row.team_id} className="grid grid-cols-[auto_1fr_2rem] items-center gap-2 text-sm">
                                    <TeamCrest initials={row.initials} color={row.color} size="sm" />
                                    <span className="bg-secondary h-2.5 overflow-hidden rounded-full">
                                        <span
                                            className="bg-turf block h-full rounded-full"
                                            style={{ width: `${(row.goals_for / maxGoals) * 100}%` }}
                                        />
                                    </span>
                                    <span className="tabular text-right font-medium">{row.goals_for}</span>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="bg-card border-border rounded-md border p-5">
                        <h2 className="font-display mb-3 text-sm font-semibold tracking-[0.12em] uppercase">Menos goleados</h2>
                        <ul className="flex flex-col gap-2">
                            {best_defense.map((row) => (
                                <li key={row.team_id} className="grid grid-cols-[auto_1fr_2rem] items-center gap-2 text-sm">
                                    <TeamCrest initials={row.initials} color={row.color} size="sm" />
                                    <span className="bg-secondary h-2.5 overflow-hidden rounded-full">
                                        <span
                                            className="bg-card-red block h-full rounded-full"
                                            style={{ width: `${(row.goals_against / maxConceded) * 100}%` }}
                                        />
                                    </span>
                                    <span className="tabular text-right font-medium">{row.goals_against}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
