import { PageHeading } from '@/components/futbolpro/page-heading';
import { StandingsTable } from '@/components/futbolpro/standings-table';
import { StatTile } from '@/components/futbolpro/stat-tile';
import { TournamentTabs } from '@/components/futbolpro/tournament-tabs';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type ScorerRow, type StandingRow, type TournamentSummary } from '@/types';
import { Head } from '@inertiajs/react';
import { FileSpreadsheet, FileText } from 'lucide-react';

interface ReportIndexProps {
    tournament: {
        id: number;
        name: string;
        location: string | null;
        start_date: string | null;
        end_date: string | null;
        status_label: string;
    };
    summary: TournamentSummary;
    standings: StandingRow[];
    scorers: ScorerRow[];
    results: { round: number; home: string; away: string; score: string; date: string | null }[];
}

export default function ReportIndex({ tournament, summary, standings, scorers, results }: ReportIndexProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Torneos', href: '/torneos' },
        { title: tournament.name, href: route('tournaments.show', tournament.id) },
        { title: 'Reporte', href: route('tournaments.report', tournament.id) },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Reporte · ${tournament.name}`} />

            <div className="flex flex-col gap-6 p-4">
                <PageHeading
                    eyebrow={tournament.name}
                    title="Reporte del torneo"
                    description="Resumen consolidado para entregar al comité organizador."
                    actions={
                        <>
                            <Button asChild>
                                <a href={route('tournaments.report.pdf', tournament.id)}>
                                    <FileText className="size-4" aria-hidden />
                                    Descargar PDF
                                </a>
                            </Button>
                            <Button variant="outline" asChild>
                                <a href={route('tournaments.report.csv', tournament.id)}>
                                    <FileSpreadsheet className="size-4" aria-hidden />
                                    Posiciones en CSV
                                </a>
                            </Button>
                        </>
                    }
                />

                <TournamentTabs tournamentId={tournament.id} />

                <section className="bg-card border-border rounded-md border p-5">
                    <h2 className="font-display text-xl font-bold tracking-wide uppercase">{tournament.name}</h2>
                    <p className="text-muted-foreground mt-1 text-sm">
                        {tournament.location ?? 'Sede no especificada'} · {tournament.start_date}
                        {tournament.end_date && ` — ${tournament.end_date}`} · {tournament.status_label}
                    </p>
                </section>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <StatTile label="Equipos" value={summary.teams} />
                    <StatTile label="Jugadores" value={summary.players} />
                    <StatTile
                        label="Partidos jugados"
                        value={`${summary.matches_played}/${summary.matches_total}`}
                        hint={`${summary.rounds} jornadas`}
                    />
                    <StatTile label="Goles" value={summary.goals} hint={`${summary.goals_average} por partido`} />
                </div>

                <section className="flex flex-col gap-3">
                    <h2 className="font-display text-lg font-bold tracking-wide uppercase">Posiciones finales</h2>
                    <StandingsTable rows={standings} showForm={false} />
                </section>

                <div className="grid gap-4 lg:grid-cols-2">
                    <section className="bg-card border-border rounded-md border">
                        <header className="border-border border-b px-4 py-3">
                            <h2 className="font-display text-sm font-semibold tracking-[0.12em] uppercase">Goleadores destacados</h2>
                        </header>
                        <ol className="divide-border divide-y">
                            {scorers.length === 0 && <li className="text-muted-foreground px-4 py-6 text-center text-sm">Sin goleadores.</li>}
                            {scorers.map((scorer, index) => (
                                <li key={scorer.player_id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                                    <span className="font-display tabular text-muted-foreground w-5 text-center font-bold">{index + 1}</span>
                                    <span className="flex-1 truncate font-medium">{scorer.player}</span>
                                    <span className="text-muted-foreground truncate text-xs">{scorer.team}</span>
                                    <span className="font-display tabular w-6 text-right font-bold">{scorer.total}</span>
                                </li>
                            ))}
                        </ol>
                    </section>

                    <section className="bg-card border-border rounded-md border">
                        <header className="border-border border-b px-4 py-3">
                            <h2 className="font-display text-sm font-semibold tracking-[0.12em] uppercase">Resultados registrados</h2>
                        </header>
                        <div className="max-h-96 overflow-y-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/50 text-muted-foreground sticky top-0 text-[11px] tracking-[0.1em] uppercase">
                                    <tr>
                                        <th scope="col" className="px-3 py-2 text-left font-semibold">
                                            J
                                        </th>
                                        <th scope="col" className="px-3 py-2 text-right font-semibold">
                                            Local
                                        </th>
                                        <th scope="col" className="px-2 py-2 text-center font-semibold">
                                            Marcador
                                        </th>
                                        <th scope="col" className="px-3 py-2 text-left font-semibold">
                                            Visitante
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-border divide-y">
                                    {results.length === 0 && (
                                        <tr>
                                            <td colSpan={4} className="text-muted-foreground px-3 py-6 text-center">
                                                Todavía no hay partidos jugados.
                                            </td>
                                        </tr>
                                    )}
                                    {results.map((result, index) => (
                                        <tr key={index}>
                                            <td className="tabular text-muted-foreground px-3 py-2">{result.round}</td>
                                            <td className="px-3 py-2 text-right font-medium">{result.home}</td>
                                            <td className="tabular px-2 py-2 text-center font-semibold">{result.score}</td>
                                            <td className="px-3 py-2 font-medium">{result.away}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
