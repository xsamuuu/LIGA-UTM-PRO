import { PageHeading } from '@/components/futbolpro/page-heading';
import { StandingsTable } from '@/components/futbolpro/standings-table';
import { TournamentTabs } from '@/components/futbolpro/tournament-tabs';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type StandingRow } from '@/types';
import { Head } from '@inertiajs/react';

interface StandingsIndexProps {
    tournament: { id: number; name: string; status_label: string; points_win: number; points_draw: number; points_loss: number };
    standings: StandingRow[];
}

export default function StandingsIndex({ tournament, standings }: StandingsIndexProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Torneos', href: '/torneos' },
        { title: tournament.name, href: route('tournaments.show', tournament.id) },
        { title: 'Posiciones', href: route('tournaments.standings', tournament.id) },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Posiciones · ${tournament.name}`} />

            <div className="flex flex-col gap-6 p-4">
                <PageHeading
                    eyebrow={tournament.name}
                    title="Tabla de posiciones"
                    description={`Se recalcula con cada resultado registrado. Victoria ${tournament.points_win} pts · Empate ${tournament.points_draw} · Derrota ${tournament.points_loss}.`}
                />

                <TournamentTabs tournamentId={tournament.id} />

                <StandingsTable rows={standings} />

                <div className="text-muted-foreground border-border rounded-md border border-dashed p-4 text-xs">
                    <p className="text-foreground mb-1 font-semibold tracking-[0.12em] uppercase">Criterios de desempate</p>
                    <ol className="list-inside list-decimal space-y-0.5">
                        <li>Mayor cantidad de puntos</li>
                        <li>Mejor diferencia de goles</li>
                        <li>Mayor cantidad de goles a favor</li>
                        <li>Resultado del enfrentamiento directo, cuando el empate es entre dos equipos</li>
                        <li>Menor cantidad de goles en contra</li>
                        <li>Orden alfabético</li>
                    </ol>
                    <p className="mt-2">
                        PJ partidos jugados · G ganados · E empatados · P perdidos · GF goles a favor · GC goles en contra · DG diferencia.
                    </p>
                </div>
            </div>
        </AppLayout>
    );
}
