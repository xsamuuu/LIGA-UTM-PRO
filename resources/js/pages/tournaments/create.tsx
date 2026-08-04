import { PageHeading } from '@/components/futbolpro/page-heading';
import { TournamentForm } from '@/components/futbolpro/tournament-form';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Torneos', href: '/torneos' },
    { title: 'Nuevo torneo', href: '/gestion/torneos/nuevo' },
];

export default function CreateTournament() {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Crear torneo" />

            <div className="flex flex-col gap-6 p-4">
                <PageHeading
                    eyebrow="Nuevo"
                    title="Crear torneo"
                    description="Define las fechas y el sistema de puntuación. Los equipos se registran en el siguiente paso."
                />

                <TournamentForm
                    action={route('tournaments.store')}
                    method="post"
                    submitLabel="Crear torneo"
                    cancelHref={route('tournaments.index')}
                    initial={{
                        name: '',
                        description: '',
                        location: '',
                        start_date: '',
                        end_date: '',
                        legs: 1,
                        points_win: 3,
                        points_draw: 1,
                        points_loss: 0,
                        status: 'draft',
                    }}
                />
            </div>
        </AppLayout>
    );
}
