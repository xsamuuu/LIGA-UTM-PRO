import { EmptyState } from '@/components/futbolpro/empty-state';
import { FlashMessage } from '@/components/futbolpro/flash-message';
import { PageHeading } from '@/components/futbolpro/page-heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type SharedData, type TournamentListItem, type TournamentStatus } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { CalendarDays, MapPin, Trophy, Users } from 'lucide-react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Torneos', href: '/torneos' }];

const statusStyles: Record<TournamentStatus, string> = {
    draft: 'bg-secondary text-secondary-foreground',
    scheduled: 'bg-chart-5/15 text-chart-5',
    in_progress: 'bg-primary/12 text-primary',
    finished: 'bg-muted text-muted-foreground',
};

export default function TournamentsIndex({ tournaments }: { tournaments: TournamentListItem[] }) {
    const { auth } = usePage<SharedData>().props;

    const remove = (tournament: TournamentListItem) => {
        if (confirm(`¿Eliminar «${tournament.name}»? Se borrarán sus equipos, jugadores y partidos.`)) {
            router.delete(route('tournaments.destroy', tournament.id), { preserveScroll: true });
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Torneos" />

            <div className="flex flex-col gap-6 p-4">
                <FlashMessage />

                <PageHeading
                    eyebrow="Competiciones"
                    title="Torneos"
                    description="Cada torneo agrupa sus equipos, su calendario y su tabla de posiciones."
                    actions={
                        auth.is_admin && (
                            <Button asChild>
                                <Link href={route('tournaments.create')}>Crear torneo</Link>
                            </Button>
                        )
                    }
                />

                {tournaments.length === 0 ? (
                    <EmptyState
                        icon={Trophy}
                        title="Sin torneos registrados"
                        description="Empieza creando un torneo: nombre, fechas y sistema de puntuación."
                        action={
                            auth.is_admin && (
                                <Button asChild>
                                    <Link href={route('tournaments.create')}>Crear torneo</Link>
                                </Button>
                            )
                        }
                    />
                ) : (
                    <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {tournaments.map((tournament) => (
                            <li
                                key={tournament.id}
                                className="bg-card border-border flex flex-col gap-3 rounded-md border p-4 transition-shadow hover:shadow-md"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <Link
                                        href={route('tournaments.show', tournament.id)}
                                        className="font-display focus-visible:ring-ring rounded text-xl leading-tight font-bold tracking-wide uppercase hover:underline focus-visible:ring-2 focus-visible:outline-none"
                                    >
                                        {tournament.name}
                                    </Link>
                                    <Badge className={statusStyles[tournament.status]} variant="secondary">
                                        {tournament.status_label}
                                    </Badge>
                                </div>

                                <dl className="text-muted-foreground grid gap-1 text-xs">
                                    <div className="flex items-center gap-1.5">
                                        <CalendarDays className="size-3.5" aria-hidden />
                                        <dt className="sr-only">Fechas</dt>
                                        <dd>
                                            {tournament.start_date}
                                            {tournament.end_date && ` — ${tournament.end_date}`}
                                        </dd>
                                    </div>
                                    {tournament.location && (
                                        <div className="flex items-center gap-1.5">
                                            <MapPin className="size-3.5" aria-hidden />
                                            <dt className="sr-only">Sede</dt>
                                            <dd className="truncate">{tournament.location}</dd>
                                        </div>
                                    )}
                                    <div className="flex items-center gap-1.5">
                                        <Users className="size-3.5" aria-hidden />
                                        <dt className="sr-only">Equipos y partidos</dt>
                                        <dd>
                                            {tournament.teams_count} equipos · {tournament.matches_count} partidos ·{' '}
                                            {tournament.legs === 2 ? 'ida y vuelta' : 'una vuelta'}
                                        </dd>
                                    </div>
                                </dl>

                                <div className="mt-auto flex flex-wrap gap-2 pt-1">
                                    <Button variant="outline" size="sm" asChild>
                                        <Link href={route('tournaments.standings', tournament.id)}>Posiciones</Link>
                                    </Button>
                                    <Button variant="outline" size="sm" asChild>
                                        <Link href={route('tournaments.matches.index', tournament.id)}>Calendario</Link>
                                    </Button>
                                    {auth.is_admin && (
                                        <>
                                            <Button variant="ghost" size="sm" asChild>
                                                <Link href={route('tournaments.edit', tournament.id)}>Editar</Link>
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-destructive hover:text-destructive"
                                                onClick={() => remove(tournament)}
                                            >
                                                Eliminar
                                            </Button>
                                        </>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </AppLayout>
    );
}
