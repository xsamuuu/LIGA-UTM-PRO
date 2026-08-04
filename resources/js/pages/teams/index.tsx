import { EmptyState } from '@/components/futbolpro/empty-state';
import { FlashMessage } from '@/components/futbolpro/flash-message';
import { PageHeading } from '@/components/futbolpro/page-heading';
import { TeamCrest } from '@/components/futbolpro/team-crest';
import { TournamentTabs } from '@/components/futbolpro/tournament-tabs';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type SharedData, type TeamSummary } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { ShieldHalf } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

interface TeamsIndexProps {
    tournament: { id: number; name: string; has_fixture: boolean };
    teams: TeamSummary[];
}

export default function TeamsIndex({ tournament, teams }: TeamsIndexProps) {
    const { auth } = usePage<SharedData>().props;
    const [editing, setEditing] = useState<TeamSummary | null>(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        name: '',
        short_name: '',
        coach: '',
        city: '',
        color: '#15803d',
    });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Torneos', href: '/torneos' },
        { title: tournament.name, href: route('tournaments.show', tournament.id) },
        { title: 'Equipos', href: route('tournaments.teams.index', tournament.id) },
    ];

    const startEdit = (team: TeamSummary) => {
        clearErrors();
        setEditing(team);
        setData({
            name: team.name,
            short_name: team.short_name ?? '',
            coach: team.coach ?? '',
            city: team.city ?? '',
            color: team.color ?? '#15803d',
        });
    };

    const cancelEdit = () => {
        setEditing(null);
        clearErrors();
        reset();
    };

    const submit: FormEventHandler = (event) => {
        event.preventDefault();

        if (editing) {
            put(route('tournaments.teams.update', [tournament.id, editing.id]), {
                preserveScroll: true,
                onSuccess: cancelEdit,
            });

            return;
        }

        post(route('tournaments.teams.store', tournament.id), {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    const remove = (team: TeamSummary) => {
        const warning = tournament.has_fixture
            ? `¿Eliminar «${team.name}»? También se borran sus jugadores y los partidos del calendario en los que participa.`
            : `¿Eliminar «${team.name}»? También se borran sus jugadores.`;

        if (confirm(warning)) {
            router.delete(route('tournaments.teams.destroy', [tournament.id, team.id]), { preserveScroll: true });
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Equipos · ${tournament.name}`} />

            <div className="flex flex-col gap-6 p-4">
                <FlashMessage />

                <PageHeading eyebrow={tournament.name} title="Equipos" description="Registra los equipos participantes y sus plantillas." />

                <TournamentTabs tournamentId={tournament.id} />

                <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
                    {auth.is_admin && (
                        <form onSubmit={submit} className="bg-card border-border flex h-fit flex-col gap-4 rounded-md border p-4">
                            <h2 className="font-display text-base font-bold tracking-wide uppercase">
                                {editing ? `Editar ${editing.name}` : 'Registrar equipo'}
                            </h2>

                            <div className="grid gap-2">
                                <Label htmlFor="name">Nombre</Label>
                                <Input id="name" value={data.name} onChange={(e) => setData('name', e.target.value)} required />
                                <InputError message={errors.name} />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="grid gap-2">
                                    <Label htmlFor="short_name">Nombre corto</Label>
                                    <Input
                                        id="short_name"
                                        value={data.short_name}
                                        onChange={(e) => setData('short_name', e.target.value)}
                                        maxLength={10}
                                        placeholder="FCI"
                                    />
                                    <InputError message={errors.short_name} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="color">Color</Label>
                                    <input
                                        id="color"
                                        type="color"
                                        value={data.color}
                                        onChange={(e) => setData('color', e.target.value)}
                                        className="border-input h-9 w-full cursor-pointer rounded-md border bg-transparent p-1"
                                    />
                                    <InputError message={errors.color} />
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="coach">Entrenador</Label>
                                <Input id="coach" value={data.coach} onChange={(e) => setData('coach', e.target.value)} />
                                <InputError message={errors.coach} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="city">Ciudad</Label>
                                <Input id="city" value={data.city} onChange={(e) => setData('city', e.target.value)} />
                                <InputError message={errors.city} />
                            </div>

                            <div className="flex items-center gap-2">
                                <Button type="submit" disabled={processing}>
                                    {editing ? 'Guardar cambios' : 'Registrar equipo'}
                                </Button>
                                {editing && (
                                    <Button type="button" variant="ghost" onClick={cancelEdit}>
                                        Cancelar
                                    </Button>
                                )}
                            </div>
                        </form>
                    )}

                    <div className="flex flex-col gap-3">
                        {teams.length === 0 ? (
                            <EmptyState
                                icon={ShieldHalf}
                                title="Sin equipos"
                                description={
                                    auth.is_admin
                                        ? 'Usa el formulario para registrar el primer equipo del torneo.'
                                        : 'El administrador aún no ha registrado equipos en este torneo.'
                                }
                            />
                        ) : (
                            <ul className="grid gap-3 sm:grid-cols-2">
                                {teams.map((team) => (
                                    <li key={team.id} className="bg-card border-border flex flex-col gap-3 rounded-md border p-4">
                                        <div className="flex items-start gap-3">
                                            <TeamCrest initials={team.initials} color={team.color} size="lg" />
                                            <div className="min-w-0 flex-1">
                                                <Link
                                                    href={route('tournaments.teams.show', [tournament.id, team.id])}
                                                    className="font-display block truncate text-lg leading-tight font-bold uppercase hover:underline"
                                                >
                                                    {team.name}
                                                </Link>
                                                <p className="text-muted-foreground text-xs">
                                                    {team.players_count} jugadores
                                                    {team.coach && ` · DT ${team.coach}`}
                                                </p>
                                                {team.city && <p className="text-muted-foreground text-xs">{team.city}</p>}
                                            </div>
                                        </div>

                                        <div className="mt-auto flex flex-wrap gap-2">
                                            <Button variant="outline" size="sm" asChild>
                                                <Link href={route('tournaments.teams.show', [tournament.id, team.id])}>Plantilla</Link>
                                            </Button>
                                            {auth.is_admin && (
                                                <>
                                                    <Button variant="ghost" size="sm" onClick={() => startEdit(team)}>
                                                        Editar
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-destructive hover:text-destructive"
                                                        onClick={() => remove(team)}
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
                </div>
            </div>
        </AppLayout>
    );
}
