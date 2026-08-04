import { PageHeading } from '@/components/futbolpro/page-heading';
import { TournamentForm } from '@/components/futbolpro/tournament-form';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';

interface EditTournamentProps {
    tournament: {
        id: number;
        name: string;
        description: string | null;
        location: string | null;
        start_date: string | null;
        end_date: string | null;
        legs: number;
        points_win: number;
        points_draw: number;
        points_loss: number;
        status: string;
    };
}

export default function EditTournament({ tournament }: EditTournamentProps) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Torneos', href: '/torneos' },
        { title: tournament.name, href: route('tournaments.show', tournament.id) },
        { title: 'Editar', href: route('tournaments.edit', tournament.id) },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Editar ${tournament.name}`} />

            <div className="flex flex-col gap-6 p-4">
                <PageHeading eyebrow="Edición" title={tournament.name} description="Los cambios se aplican al torneo y a su tabla de posiciones." />

                <TournamentForm
                    action={route('tournaments.update', tournament.id)}
                    method="put"
                    submitLabel="Guardar cambios"
                    cancelHref={route('tournaments.show', tournament.id)}
                    initial={{
                        name: tournament.name,
                        description: tournament.description ?? '',
                        location: tournament.location ?? '',
                        start_date: tournament.start_date ?? '',
                        end_date: tournament.end_date ?? '',
                        legs: tournament.legs,
                        points_win: tournament.points_win,
                        points_draw: tournament.points_draw,
                        points_loss: tournament.points_loss,
                        status: tournament.status,
                    }}
                />
            </div>
        </AppLayout>
    );
}
