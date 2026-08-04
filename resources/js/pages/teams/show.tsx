import { FlashMessage } from '@/components/futbolpro/flash-message';
import { PageHeading } from '@/components/futbolpro/page-heading';
import { TeamCrest } from '@/components/futbolpro/team-crest';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type PlayerPosition, type PlayerRow, type SharedData } from '@/types';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Star } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

interface TeamShowProps {
    tournament: { id: number; name: string };
    team: { id: number; name: string; short_name: string | null; coach: string | null; city: string | null; color: string | null; initials: string };
    players: PlayerRow[];
}

const positions: { value: PlayerPosition; label: string }[] = [
    { value: 'portero', label: 'Portero' },
    { value: 'defensa', label: 'Defensa' },
    { value: 'mediocampista', label: 'Mediocampista' },
    { value: 'delantero', label: 'Delantero' },
];

const positionOrder: PlayerPosition[] = ['portero', 'defensa', 'mediocampista', 'delantero'];

export default function TeamShow({ tournament, team, players }: TeamShowProps) {
    const { auth } = usePage<SharedData>().props;
    const [editing, setEditing] = useState<PlayerRow | null>(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        first_name: '',
        last_name: '',
        identification: '',
        jersey_number: '',
        position: 'delantero' as PlayerPosition,
        birth_date: '',
        is_captain: false as boolean,
    });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Torneos', href: '/torneos' },
        { title: tournament.name, href: route('tournaments.show', tournament.id) },
        { title: 'Equipos', href: route('tournaments.teams.index', tournament.id) },
        { title: team.name, href: route('tournaments.teams.show', [tournament.id, team.id]) },
    ];

    const startEdit = (player: PlayerRow) => {
        clearErrors();
        setEditing(player);
        setData({
            first_name: player.first_name,
            last_name: player.last_name,
            identification: player.identification ?? '',
            jersey_number: String(player.jersey_number),
            position: player.position,
            birth_date: player.birth_date ?? '',
            is_captain: player.is_captain,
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
            put(route('tournaments.players.update', [tournament.id, team.id, editing.id]), {
                preserveScroll: true,
                onSuccess: cancelEdit,
            });

            return;
        }

        post(route('tournaments.players.store', [tournament.id, team.id]), {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    const remove = (player: PlayerRow) => {
        if (confirm(`¿Dar de baja a ${player.full_name}?`)) {
            router.delete(route('tournaments.players.destroy', [tournament.id, team.id, player.id]), { preserveScroll: true });
        }
    };

    const grouped = positionOrder
        .map((position) => ({
            position,
            label: positions.find((p) => p.value === position)!.label,
            players: players.filter((player) => player.position === position),
        }))
        .filter((group) => group.players.length > 0);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`${team.name} · ${tournament.name}`} />

            <div className="flex flex-col gap-6 p-4">
                <FlashMessage />

                <div className="flex items-center gap-4">
                    <TeamCrest initials={team.initials} color={team.color} size="lg" />
                    <PageHeading
                        eyebrow={tournament.name}
                        title={team.name}
                        description={[team.coach && `DT ${team.coach}`, team.city, `${players.length} jugadores`].filter(Boolean).join(' · ')}
                        className="flex-1"
                        actions={
                            <Button variant="outline" asChild>
                                <Link href={route('tournaments.teams.index', tournament.id)}>Volver a equipos</Link>
                            </Button>
                        }
                    />
                </div>

                <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
                    {auth.is_admin && (
                        <form onSubmit={submit} className="bg-card border-border flex h-fit flex-col gap-4 rounded-md border p-4">
                            <h2 className="font-display text-base font-bold tracking-wide uppercase">
                                {editing ? `Editar #${editing.jersey_number}` : 'Registrar jugador'}
                            </h2>

                            <div className="grid gap-2">
                                <Label htmlFor="first_name">Nombres</Label>
                                <Input id="first_name" value={data.first_name} onChange={(e) => setData('first_name', e.target.value)} required />
                                <InputError message={errors.first_name} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="last_name">Apellidos</Label>
                                <Input id="last_name" value={data.last_name} onChange={(e) => setData('last_name', e.target.value)} required />
                                <InputError message={errors.last_name} />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="grid gap-2">
                                    <Label htmlFor="jersey_number">Dorsal</Label>
                                    <Input
                                        id="jersey_number"
                                        type="number"
                                        min={1}
                                        max={99}
                                        value={data.jersey_number}
                                        onChange={(e) => setData('jersey_number', e.target.value)}
                                        required
                                    />
                                    <InputError message={errors.jersey_number} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="position">Posición</Label>
                                    <select
                                        id="position"
                                        value={data.position}
                                        onChange={(e) => setData('position', e.target.value as PlayerPosition)}
                                        className="border-input bg-background focus-visible:ring-ring h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                                    >
                                        {positions.map((position) => (
                                            <option key={position.value} value={position.value}>
                                                {position.label}
                                            </option>
                                        ))}
                                    </select>
                                    <InputError message={errors.position} />
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="identification">Cédula</Label>
                                <Input id="identification" value={data.identification} onChange={(e) => setData('identification', e.target.value)} />
                                <InputError message={errors.identification} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="birth_date">Fecha de nacimiento</Label>
                                <Input id="birth_date" type="date" value={data.birth_date} onChange={(e) => setData('birth_date', e.target.value)} />
                                <InputError message={errors.birth_date} />
                            </div>

                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={data.is_captain}
                                    onChange={(e) => setData('is_captain', e.target.checked)}
                                    className="border-input size-4 rounded"
                                />
                                Es capitán del equipo
                            </label>

                            <div className="flex items-center gap-2">
                                <Button type="submit" disabled={processing}>
                                    {editing ? 'Guardar cambios' : 'Registrar jugador'}
                                </Button>
                                {editing && (
                                    <Button type="button" variant="ghost" onClick={cancelEdit}>
                                        Cancelar
                                    </Button>
                                )}
                            </div>
                        </form>
                    )}

                    <div className="flex flex-col gap-5">
                        {players.length === 0 && (
                            <p className="text-muted-foreground border-border rounded-md border border-dashed px-4 py-10 text-center text-sm">
                                {auth.is_admin ? 'Registra el primer jugador con el formulario.' : 'Este equipo aún no tiene jugadores registrados.'}
                            </p>
                        )}

                        {grouped.map((group) => (
                            <section key={group.position} className="flex flex-col gap-2">
                                <h2 className="text-muted-foreground text-[11px] font-semibold tracking-[0.14em] uppercase">
                                    {group.label}s · {group.players.length}
                                </h2>
                                <ul className="divide-border bg-card border-border divide-y rounded-md border">
                                    {group.players.map((player) => (
                                        <li key={player.id} className="flex items-center gap-3 px-3 py-2.5">
                                            <span className="font-display tabular text-muted-foreground w-8 text-center text-xl font-bold">
                                                {player.jersey_number}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                                                    {player.full_name}
                                                    {player.is_captain && (
                                                        <span title="Capitán">
                                                            <Star className="text-card-yellow size-3.5 fill-current" aria-label="Capitán" />
                                                        </span>
                                                    )}
                                                </p>
                                                <p className="text-muted-foreground text-xs">
                                                    {player.goals > 0 ? `${player.goals} ${player.goals === 1 ? 'gol' : 'goles'}` : 'Sin goles'}
                                                    {player.identification && ` · ${player.identification}`}
                                                </p>
                                            </div>
                                            {auth.is_admin && (
                                                <div className="flex shrink-0 gap-1">
                                                    <Button variant="ghost" size="sm" onClick={() => startEdit(player)}>
                                                        Editar
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-destructive hover:text-destructive"
                                                        onClick={() => remove(player)}
                                                    >
                                                        Baja
                                                    </Button>
                                                </div>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ))}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
