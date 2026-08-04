import { PageHeading } from '@/components/futbolpro/page-heading';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type MatchEventInput, type MatchEventType, type Squad } from '@/types';
import { type FormDataConvertible } from '@inertiajs/core';
import { Head, Link, useForm } from '@inertiajs/react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { FormEventHandler } from 'react';

interface MatchEditProps {
    tournament: { id: number; name: string };
    match: {
        id: number;
        round: number;
        home_team: { id: number; name: string };
        away_team: { id: number; name: string };
        home_score: number | null;
        away_score: number | null;
        status: 'scheduled' | 'played' | 'cancelled';
        extra_time: boolean;
        venue: string | null;
        notes: string | null;
        scheduled_at: string | null;
        events: MatchEventInput[];
    };
    squads: Squad[];
}

const eventTypes: { value: MatchEventType; label: string }[] = [
    { value: 'goal', label: 'Gol' },
    { value: 'own_goal', label: 'Autogol' },
    { value: 'assist', label: 'Asistencia' },
    { value: 'yellow_card', label: 'Tarjeta amarilla' },
    { value: 'red_card', label: 'Tarjeta roja' },
];

const statuses = [
    { value: 'played', label: 'Jugado' },
    { value: 'scheduled', label: 'Por jugar' },
    { value: 'cancelled', label: 'Suspendido' },
];

type MatchStatus = 'scheduled' | 'played' | 'cancelled';

interface ResultFormValues {
    home_score: number;
    away_score: number;
    status: MatchStatus;
    extra_time: boolean;
    venue: string;
    notes: string;
    events: MatchEventInput[];
    [key: string]: FormDataConvertible;
}

export default function MatchEdit({ tournament, match, squads }: MatchEditProps) {
    const { data, setData, put, processing, errors } = useForm<ResultFormValues>({
        home_score: match.home_score ?? 0,
        away_score: match.away_score ?? 0,
        // Al abrir un partido pendiente se asume que ya se jugó: es la razón
        // habitual para entrar a esta pantalla.
        status: match.status === 'scheduled' ? 'played' : match.status,
        extra_time: match.extra_time,
        venue: match.venue ?? '',
        notes: match.notes ?? '',
        events: match.events,
    });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Torneos', href: '/torneos' },
        { title: tournament.name, href: route('tournaments.show', tournament.id) },
        { title: 'Calendario', href: route('tournaments.matches.index', tournament.id) },
        { title: `Jornada ${match.round}`, href: route('tournaments.matches.edit', [tournament.id, match.id]) },
    ];

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        put(route('tournaments.matches.update', [tournament.id, match.id]));
    };

    const addEvent = () => {
        const firstPlayer = squads[0]?.players[0]?.id;

        if (!firstPlayer) {
            return;
        }

        setData('events', [...data.events, { player_id: firstPlayer, type: 'goal', minute: null }]);
    };

    const updateEvent = (index: number, changes: Partial<MatchEventInput>) => {
        setData(
            'events',
            data.events.map((item, position) => (position === index ? { ...item, ...changes } : item)),
        );
    };

    const removeEvent = (index: number) => {
        setData(
            'events',
            data.events.filter((_, position) => position !== index),
        );
    };

    const scoreStepper = (side: 'home_score' | 'away_score', label: string) => {
        const value = side === 'home_score' ? data.home_score : data.away_score;

        return (
            <div className="flex flex-col items-center gap-2">
                <span className="text-muted-foreground max-w-[10rem] truncate text-center text-xs font-semibold tracking-[0.1em] uppercase">
                    {label}
                </span>
                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => setData(side, Math.max(0, value - 1))}
                        aria-label={`Quitar un gol a ${label}`}
                    >
                        <Minus className="size-4" />
                    </Button>
                    <input
                        type="number"
                        min={0}
                        max={50}
                        value={value}
                        onChange={(event) => setData(side, Math.max(0, Number(event.target.value)))}
                        aria-label={`Goles de ${label}`}
                        className="font-display bg-pitch tabular w-20 rounded-md py-2 text-center text-4xl font-bold text-white focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
                    />
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => setData(side, Math.min(50, value + 1))}
                        aria-label={`Sumar un gol a ${label}`}
                    >
                        <Plus className="size-4" />
                    </Button>
                </div>
            </div>
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Resultado · ${match.home_team.name} vs ${match.away_team.name}`} />

            <form onSubmit={submit} className="flex flex-col gap-6 p-4">
                <PageHeading
                    eyebrow={`${tournament.name} · Jornada ${match.round}`}
                    title="Registrar resultado"
                    description={match.scheduled_at ? `Programado para el ${match.scheduled_at}` : undefined}
                    actions={
                        <Button type="button" variant="ghost" asChild>
                            <Link href={route('tournaments.matches.index', tournament.id)}>Volver al calendario</Link>
                        </Button>
                    }
                />

                <section className="bg-card border-border flex flex-col items-center gap-6 rounded-md border p-6">
                    <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10">
                        {scoreStepper('home_score', match.home_team.name)}
                        <span className="font-display text-muted-foreground text-2xl font-bold">:</span>
                        {scoreStepper('away_score', match.away_team.name)}
                    </div>

                    <InputError message={errors.home_score ?? errors.away_score} />

                    <Label className="flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3">
                        <Checkbox
                            checked={data.extra_time}
                            disabled={data.status !== 'played'}
                            onCheckedChange={(checked) => setData('extra_time', checked === true)}
                        />
                        <span>
                            <span className="block">Hubo tiempo extra</span>
                            <span className="text-muted-foreground block text-xs font-normal">
                                Marca esta opción si el resultado final se decidió después de los 90 minutos.
                            </span>
                        </span>
                    </Label>
                    <InputError message={errors.extra_time} />

                    <div className="grid w-full max-w-xl gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="status">Estado del partido</Label>
                            <select
                                id="status"
                                value={data.status}
                                onChange={(event) => setData('status', event.target.value as MatchStatus)}
                                className="border-input bg-background focus-visible:ring-ring h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                            >
                                {statuses.map((status) => (
                                    <option key={status.value} value={status.value}>
                                        {status.label}
                                    </option>
                                ))}
                            </select>
                            <InputError message={errors.status} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="venue">Sede</Label>
                            <Input id="venue" value={data.venue} onChange={(event) => setData('venue', event.target.value)} />
                            <InputError message={errors.venue} />
                        </div>
                    </div>

                    <div className="grid w-full max-w-xl gap-2">
                        <Label htmlFor="notes">Observaciones</Label>
                        <textarea
                            id="notes"
                            rows={2}
                            value={data.notes}
                            onChange={(event) => setData('notes', event.target.value)}
                            placeholder="Incidencias del partido, cambios de sede, etc."
                            className="border-input bg-background focus-visible:ring-ring w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
                        />
                        <InputError message={errors.notes} />
                    </div>
                </section>

                <section className="bg-card border-border flex flex-col gap-4 rounded-md border p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="font-display text-base font-bold tracking-wide uppercase">Goles y tarjetas</h2>
                            <p className="text-muted-foreground text-sm">
                                Estos registros alimentan la tabla de goleadores y el reporte disciplinario.
                            </p>
                        </div>
                        <Button type="button" variant="outline" onClick={addEvent}>
                            Agregar evento
                        </Button>
                    </div>

                    <InputError message={errors.events} />

                    {data.events.length === 0 ? (
                        <p className="text-muted-foreground border-border rounded-md border border-dashed px-4 py-6 text-center text-sm">
                            Sin eventos registrados. El marcador se guarda igual; los eventos son opcionales.
                        </p>
                    ) : (
                        <ul className="flex flex-col gap-2">
                            {data.events.map((event, index) => (
                                <li key={index} className="grid gap-2 sm:grid-cols-[1fr_12rem_6rem_auto] sm:items-end">
                                    <div className="grid gap-1">
                                        <Label htmlFor={`event-player-${index}`} className="text-xs">
                                            Jugador
                                        </Label>
                                        <select
                                            id={`event-player-${index}`}
                                            value={event.player_id}
                                            onChange={(e) => updateEvent(index, { player_id: Number(e.target.value) })}
                                            className="border-input bg-background focus-visible:ring-ring h-9 w-full rounded-md border px-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
                                        >
                                            {squads.map((squad) => (
                                                <optgroup key={squad.team_id} label={squad.team}>
                                                    {squad.players.map((player) => (
                                                        <option key={player.id} value={player.id}>
                                                            {player.label}
                                                        </option>
                                                    ))}
                                                </optgroup>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="grid gap-1">
                                        <Label htmlFor={`event-type-${index}`} className="text-xs">
                                            Tipo
                                        </Label>
                                        <select
                                            id={`event-type-${index}`}
                                            value={event.type}
                                            onChange={(e) => updateEvent(index, { type: e.target.value as MatchEventType })}
                                            className="border-input bg-background focus-visible:ring-ring h-9 w-full rounded-md border px-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
                                        >
                                            {eventTypes.map((type) => (
                                                <option key={type.value} value={type.value}>
                                                    {type.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="grid gap-1">
                                        <Label htmlFor={`event-minute-${index}`} className="text-xs">
                                            Minuto
                                        </Label>
                                        <Input
                                            id={`event-minute-${index}`}
                                            type="number"
                                            min={1}
                                            max={130}
                                            value={event.minute ?? ''}
                                            onChange={(e) => updateEvent(index, { minute: e.target.value === '' ? null : Number(e.target.value) })}
                                        />
                                    </div>

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="text-destructive hover:text-destructive"
                                        onClick={() => removeEvent(index)}
                                        aria-label={`Quitar evento ${index + 1}`}
                                    >
                                        <Trash2 className="size-4" />
                                    </Button>

                                    <InputError className="sm:col-span-4" message={(errors as Record<string, string>)[`events.${index}.player_id`]} />
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <div className="flex items-center gap-3">
                    <Button type="submit" disabled={processing}>
                        Guardar resultado
                    </Button>
                    <Button type="button" variant="ghost" asChild>
                        <Link href={route('tournaments.matches.index', tournament.id)}>Cancelar</Link>
                    </Button>
                </div>
            </form>
        </AppLayout>
    );
}
