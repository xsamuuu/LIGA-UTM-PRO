import AppLogoIcon from '@/components/app-logo-icon';
import { MatchRow } from '@/components/futbolpro/match-row';
import { StandingsTable } from '@/components/futbolpro/standings-table';
import { StatTile } from '@/components/futbolpro/stat-tile';
import { cn } from '@/lib/utils';
import { type ScorerRow, type SharedData, type StandingRow, type TournamentSummary } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { CalendarDays, MapPin } from 'lucide-react';
import { useState } from 'react';

interface PublicRound {
    round: number;
    matches: {
        id: number;
        round: number;
        home: string;
        away: string;
        home_initials: string;
        away_initials: string;
        home_score: number | null;
        away_score: number | null;
        is_played: boolean;
        extra_time: boolean;
        status: 'scheduled' | 'played' | 'cancelled';
        scheduled_at: string | null;
        venue: string | null;
    }[];
}

interface PublicTournamentProps {
    tournament: {
        name: string;
        slug: string;
        description: string | null;
        location: string | null;
        start_date: string | null;
        end_date: string | null;
        status_label: string;
    };
    standings: StandingRow[];
    summary: TournamentSummary;
    scorers: ScorerRow[];
    rounds: PublicRound[];
}

type Panel = 'posiciones' | 'calendario' | 'goleadores';

const panels: { id: Panel; label: string }[] = [
    { id: 'posiciones', label: 'Posiciones' },
    { id: 'calendario', label: 'Calendario' },
    { id: 'goleadores', label: 'Goleadores' },
];

export default function PublicTournament({ tournament, standings, summary, scorers, rounds }: PublicTournamentProps) {
    const { auth } = usePage<SharedData>().props;
    const [panel, setPanel] = useState<Panel>('posiciones');

    return (
        <>
            <Head title={tournament.name} />

            <div className="bg-background flex min-h-screen flex-col">
                <header className="bg-pitch text-white">
                    <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
                        <Link href="/" className="flex items-center gap-2">
                            <AppLogoIcon className="text-card-yellow size-6" />
                            <span className="font-display text-xl leading-none font-bold tracking-wide uppercase">
                                Futbol<span className="text-card-yellow">Pro</span>
                            </span>
                        </Link>
                        <Link
                            href={auth?.user ? route('dashboard') : route('login')}
                            className="focus-visible:ring-card-yellow rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:outline-none"
                        >
                            {auth?.user ? 'Ir al panel' : 'Iniciar sesión'}
                        </Link>
                    </div>
                </header>

                <section className="bg-pitch pitch-stripes text-white">
                    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
                        <p className="text-card-yellow text-[11px] font-semibold tracking-[0.22em] uppercase">{tournament.status_label}</p>
                        <h1 className="font-display mt-2 text-4xl leading-none font-bold uppercase sm:text-5xl">{tournament.name}</h1>
                        {tournament.description && <p className="mt-3 max-w-2xl text-sm text-white/70">{tournament.description}</p>}

                        <dl className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-white/70">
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
                        </dl>
                    </div>
                </section>

                <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <StatTile label="Equipos" value={summary.teams} />
                        <StatTile label="Partidos jugados" value={`${summary.matches_played}/${summary.matches_total}`} />
                        <StatTile label="Goles" value={summary.goals} hint={`${summary.goals_average} por partido`} />
                        <StatTile label="Jornadas" value={summary.rounds} />
                    </div>

                    <div role="tablist" aria-label="Secciones del torneo" className="border-border mt-8 flex gap-1 border-b">
                        {panels.map((item) => (
                            <button
                                key={item.id}
                                role="tab"
                                type="button"
                                aria-selected={panel === item.id}
                                onClick={() => setPanel(item.id)}
                                className={cn(
                                    'focus-visible:ring-ring relative rounded-t-md px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none',
                                    panel === item.id
                                        ? 'text-foreground after:bg-primary after:absolute after:inset-x-2 after:-bottom-px after:h-[2px] after:content-[""]'
                                        : 'text-muted-foreground hover:text-foreground',
                                )}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>

                    <div className="mt-6">
                        {panel === 'posiciones' && <StandingsTable rows={standings} />}

                        {panel === 'calendario' && (
                            <div className="flex flex-col gap-6">
                                {rounds.length === 0 && (
                                    <p className="text-muted-foreground border-border rounded-md border border-dashed px-4 py-10 text-center text-sm">
                                        El calendario todavía no está publicado.
                                    </p>
                                )}
                                {rounds.map((round) => (
                                    <section key={round.round} className="flex flex-col gap-2">
                                        <h2 className="font-display text-lg font-bold tracking-wide uppercase">Jornada {round.round}</h2>
                                        <div className="flex flex-col gap-2">
                                            {round.matches.map((match) => (
                                                <MatchRow
                                                    key={match.id}
                                                    home={{ name: match.home, initials: match.home_initials }}
                                                    away={{ name: match.away, initials: match.away_initials }}
                                                    homeScore={match.home_score}
                                                    awayScore={match.away_score}
                                                    isPlayed={match.is_played}
                                                    extraTime={match.extra_time}
                                                    status={match.status}
                                                    scheduledAt={match.scheduled_at}
                                                    venue={match.venue}
                                                />
                                            ))}
                                        </div>
                                    </section>
                                ))}
                            </div>
                        )}

                        {panel === 'goleadores' && (
                            <ol className="divide-border bg-card border-border divide-y rounded-md border">
                                {scorers.length === 0 && (
                                    <li className="text-muted-foreground px-4 py-10 text-center text-sm">Aún no hay goleadores registrados.</li>
                                )}
                                {scorers.map((scorer, index) => (
                                    <li key={scorer.player_id} className="flex items-center gap-3 px-4 py-3">
                                        <span className="font-display tabular text-muted-foreground w-6 text-center text-xl font-bold">
                                            {index + 1}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-medium">{scorer.player}</p>
                                            <p className="text-muted-foreground truncate text-xs">
                                                #{scorer.jersey_number} · {scorer.team}
                                            </p>
                                        </div>
                                        <span className="font-display tabular text-2xl font-bold">{scorer.total}</span>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </div>
                </main>

                <footer className="bg-pitch text-sm text-white/60">
                    <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 sm:px-6">
                        <p>FutbolPro · Sistema de gestión de torneos de fútbol</p>
                        <Link href="/" className="hover:text-white">
                            Ver todos los torneos
                        </Link>
                    </div>
                </footer>
            </div>
        </>
    );
}
