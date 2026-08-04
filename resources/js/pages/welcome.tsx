import AppLogoIcon from '@/components/app-logo-icon';
import { TeamCrest } from '@/components/futbolpro/team-crest';
import { type SharedData, type StandingRow } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, CalendarDays, MapPin } from 'lucide-react';

interface PublicTournamentItem {
    name: string;
    slug: string;
    location: string | null;
    start_date: string | null;
    status: string;
    status_label: string;
    teams_count: number;
}

interface Spotlight {
    name: string;
    slug: string;
    location: string | null;
    status_label: string;
    round: number | null;
    results: {
        id: number;
        home: string;
        away: string;
        home_full: string;
        away_full: string;
        home_score: number;
        away_score: number;
    }[];
    podium: StandingRow[];
}

interface WelcomeProps {
    tournaments: PublicTournamentItem[];
    spotlight: Spotlight | null;
}

export default function Welcome({ tournaments, spotlight }: WelcomeProps) {
    const { auth } = usePage<SharedData>().props;

    return (
        <>
            <Head title="Torneos en vivo" />

            <div className="bg-background flex min-h-screen flex-col">
                <header className="bg-pitch text-white">
                    <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
                        <Link href="/" className="text-card-yellow flex items-center gap-2">
                            <AppLogoIcon className="size-6" />
                            <span className="font-display text-xl leading-none font-bold tracking-wide text-white uppercase">
                                Futbol<span className="text-card-yellow">Pro</span>
                            </span>
                        </Link>

                        <nav className="flex items-center gap-1 text-sm">
                            {auth?.user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="focus-visible:ring-card-yellow rounded-md px-3 py-1.5 font-medium transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:outline-none"
                                >
                                    Ir al panel
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('login')}
                                        className="focus-visible:ring-card-yellow rounded-md px-3 py-1.5 font-medium transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:outline-none"
                                    >
                                        Iniciar sesión
                                    </Link>
                                    <Link
                                        href={route('register')}
                                        className="bg-card-yellow text-pitch focus-visible:ring-card-yellow rounded-md px-3 py-1.5 font-semibold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-pitch)] focus-visible:outline-none"
                                    >
                                        Crear cuenta
                                    </Link>
                                </>
                            )}
                        </nav>
                    </div>
                </header>

                {/*
                  El hero muestra la última jornada real del torneo destacado:
                  el marcador es lo que la gente viene a ver.
                */}
                <section className="bg-pitch pitch-stripes text-white">
                    <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:py-16">
                        <div className="flex flex-col justify-center">
                            <p className="text-card-yellow text-[11px] font-semibold tracking-[0.22em] uppercase">
                                {spotlight ? spotlight.status_label : 'Gestión de torneos de fútbol'}
                            </p>
                            <h1 className="font-display mt-3 text-5xl leading-[0.92] font-bold uppercase sm:text-6xl lg:text-7xl">
                                {spotlight ? spotlight.name : 'Tu torneo, de la inscripción a la tabla final'}
                            </h1>
                            <p className="mt-4 max-w-lg text-white/70">
                                Calendario automático, resultados al instante y tabla de posiciones que se recalcula sola. Consulta abierta para
                                jugadores e hinchas.
                            </p>

                            <div className="mt-7 flex flex-wrap items-center gap-3">
                                {spotlight && (
                                    <Link
                                        href={route('public.tournament', spotlight.slug)}
                                        className="bg-card-yellow text-pitch focus-visible:ring-card-yellow group inline-flex items-center gap-2 rounded-md px-4 py-2.5 font-semibold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-pitch)] focus-visible:outline-none"
                                    >
                                        Ver el torneo
                                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                                    </Link>
                                )}
                                <a
                                    href="#torneos"
                                    className="focus-visible:ring-card-yellow rounded-md border border-white/25 px-4 py-2.5 font-medium transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:outline-none"
                                >
                                    Todos los torneos
                                </a>
                            </div>
                        </div>

                        {spotlight && spotlight.results.length > 0 ? (
                            <div className="bg-pitch-soft/80 rounded-lg border border-white/10 p-5 backdrop-blur-sm">
                                <p className="text-[11px] font-semibold tracking-[0.18em] text-white/50 uppercase">Jornada {spotlight.round}</p>

                                <ul className="mt-3 flex flex-col">
                                    {spotlight.results.map((result) => (
                                        <li
                                            key={result.id}
                                            className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-white/10 py-3 last:border-0"
                                        >
                                            <span className="truncate text-right text-sm text-white/80" title={result.home_full}>
                                                {result.home_full}
                                            </span>
                                            <span className="font-display tabular flex items-center gap-2 text-3xl leading-none font-bold">
                                                <span className={result.home_score > result.away_score ? 'text-white' : 'text-white/50'}>
                                                    {result.home_score}
                                                </span>
                                                <span className="text-white/25">–</span>
                                                <span className={result.away_score > result.home_score ? 'text-white' : 'text-white/50'}>
                                                    {result.away_score}
                                                </span>
                                            </span>
                                            <span className="truncate text-sm text-white/80" title={result.away_full}>
                                                {result.away_full}
                                            </span>
                                        </li>
                                    ))}
                                </ul>

                                {spotlight.podium.length > 0 && (
                                    <div className="mt-5">
                                        <div className="chalk-rule" aria-hidden />
                                        <p className="mt-4 text-[11px] font-semibold tracking-[0.18em] text-white/50 uppercase">
                                            Lo alto de la tabla
                                        </p>
                                        <ol className="mt-2 flex flex-col gap-1.5">
                                            {spotlight.podium.map((row) => (
                                                <li key={row.team_id} className="flex items-center gap-3 text-sm">
                                                    <span className="font-display tabular w-4 text-lg font-bold text-white/40">{row.position}</span>
                                                    <TeamCrest initials={row.initials} color={row.color} size="sm" />
                                                    <span className="flex-1 truncate">{row.team}</span>
                                                    <span className="font-display tabular text-lg font-bold">{row.points}</span>
                                                </li>
                                            ))}
                                        </ol>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="flex items-center justify-center rounded-lg border border-dashed border-white/20 p-8 text-center text-sm text-white/60">
                                Cuando se registre el primer resultado, aquí aparecerán los marcadores de la jornada.
                            </div>
                        )}
                    </div>
                </section>

                <main id="torneos" className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6">
                    <h2 className="font-display text-2xl font-bold tracking-wide uppercase">Torneos</h2>
                    <p className="text-muted-foreground mt-1 text-sm">Entra a cualquiera para ver su calendario, resultados y estadísticas.</p>

                    {tournaments.length === 0 ? (
                        <p className="text-muted-foreground border-border mt-6 rounded-md border border-dashed px-4 py-12 text-center text-sm">
                            Todavía no hay torneos publicados.
                        </p>
                    ) : (
                        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {tournaments.map((tournament) => (
                                <li key={tournament.slug}>
                                    <Link
                                        href={route('public.tournament', tournament.slug)}
                                        className="bg-card border-border hover:border-primary/40 focus-visible:ring-ring flex h-full flex-col gap-3 rounded-md border p-4 transition-colors focus-visible:ring-2 focus-visible:outline-none"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <h3 className="font-display text-lg leading-tight font-bold uppercase">{tournament.name}</h3>
                                            <span className="bg-secondary text-secondary-foreground shrink-0 rounded px-2 py-0.5 text-[11px] font-medium">
                                                {tournament.status_label}
                                            </span>
                                        </div>

                                        <div className="text-muted-foreground mt-auto flex flex-col gap-1 text-xs">
                                            <span className="flex items-center gap-1.5">
                                                <CalendarDays className="size-3.5" aria-hidden />
                                                {tournament.start_date}
                                            </span>
                                            {tournament.location && (
                                                <span className="flex items-center gap-1.5">
                                                    <MapPin className="size-3.5" aria-hidden />
                                                    <span className="truncate">{tournament.location}</span>
                                                </span>
                                            )}
                                            <span>{tournament.teams_count} equipos</span>
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </main>

                <footer className="bg-pitch text-sm text-white/60">
                    <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 sm:px-6">
                        <p>FutbolPro · Sistema de gestión de torneos de fútbol</p>
                        <p>Universidad Técnica de Manabí</p>
                    </div>
                </footer>
            </div>
        </>
    );
}
