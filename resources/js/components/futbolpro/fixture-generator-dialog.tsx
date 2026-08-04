import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type FormDataConvertible } from '@inertiajs/core';
import { useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';

interface FixtureTeam {
    id: number;
    name: string;
}

interface FixtureTournament {
    id: number;
    has_fixture: boolean;
    start_date: string | null;
    legs: number;
    location: string | null;
}

interface ManualMatch {
    [key: string]: FormDataConvertible;
    round: number;
    home_team_id: number;
    away_team_id: number;
    scheduled_at: string;
    venue: string;
}

interface FixtureFormData {
    [key: string]: FormDataConvertible;
    mode: 'automatic' | 'manual';
    force: boolean;
    replace_existing: boolean;
    team_ids: number[];
    legs: number;
    start_date: string;
    first_kickoff: string;
    days_between_rounds: number;
    minutes_between_matches: number;
    venue: string;
    matches: ManualMatch[];
}

export function FixtureGeneratorDialog({
    tournament,
    teams,
    open,
    onOpenChange,
}: {
    tournament: FixtureTournament;
    teams: FixtureTeam[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const defaultDate = tournament.start_date ?? new Date().toISOString().slice(0, 10);
    const { data, setData, post, processing, errors, reset } = useForm<FixtureFormData>({
        mode: 'automatic',
        force: tournament.has_fixture,
        replace_existing: false,
        team_ids: teams.map((team) => team.id),
        legs: tournament.legs || 1,
        start_date: tournament.start_date ?? new Date().toISOString().slice(0, 10),
        first_kickoff: '15:00',
        days_between_rounds: 7,
        minutes_between_matches: 120,
        venue: tournament.location ?? '',
        matches: [],
    });

    useEffect(() => {
        if (open) {
            reset();
            setData('force', tournament.has_fixture);
        }
    }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

    const toggleTeam = (teamId: number, selected: boolean) => {
        setData('team_ids', selected ? [...data.team_ids, teamId] : data.team_ids.filter((id) => id !== teamId));
    };

    const addManualMatch = () => {
        if (teams.length < 2) return;

        setData('matches', [
            ...data.matches,
            {
                round: data.matches.length ? Math.max(...data.matches.map((match) => match.round)) : 1,
                home_team_id: teams[0].id,
                away_team_id: teams[1].id,
                scheduled_at: `${defaultDate}T15:00`,
                venue: tournament.location ?? '',
            },
        ]);
    };

    const updateManualMatch = <K extends keyof ManualMatch>(index: number, key: K, value: ManualMatch[K]) => {
        setData('matches', data.matches.map((match, matchIndex) => (matchIndex === index ? { ...match, [key]: value } : match)));
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        post(route('tournaments.fixture.store', tournament.id), {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        });
    };

    const field = 'grid gap-2';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
                <form onSubmit={submit} className="grid gap-5">
                    <DialogHeader>
                        <DialogTitle>{tournament.has_fixture ? 'Regenerar calendario' : 'Configurar calendario'}</DialogTitle>
                        <DialogDescription>
                            Genera todos contra todos automáticamente o arma cada partido de forma manual. La tabla de posiciones se creará con los equipos incluidos.
                        </DialogDescription>
                    </DialogHeader>

                    {tournament.has_fixture && data.mode === 'automatic' && (
                        <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
                            Al regenerar se borrarán los partidos y resultados del calendario actual.
                        </p>
                    )}

                    {tournament.has_fixture && data.mode === 'manual' && (
                        <p className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
                            Los partidos que agregues se sumarán al calendario actual. No se borrarán partidos ni resultados existentes.
                        </p>
                    )}

                    <div className="grid grid-cols-2 gap-2 rounded-md bg-muted p-1">
                        <Button type="button" variant={data.mode === 'automatic' ? 'default' : 'ghost'} onClick={() => setData('mode', 'automatic')}>
                            Horario automático
                        </Button>
                        <Button type="button" variant={data.mode === 'manual' ? 'default' : 'ghost'} onClick={() => setData('mode', 'manual')}>
                            Horario manual
                        </Button>
                    </div>

                    {data.mode === 'automatic' ? <>
                    <fieldset className="grid gap-2">
                        <div className="flex items-center justify-between gap-3">
                            <legend className="text-sm font-medium">Equipos participantes ({data.team_ids.length})</legend>
                            <div className="flex gap-2 text-xs">
                                <button type="button" className="text-primary underline" onClick={() => setData('team_ids', teams.map((team) => team.id))}>Todos</button>
                                <button type="button" className="text-muted-foreground underline" onClick={() => setData('team_ids', [])}>Ninguno</button>
                            </div>
                        </div>
                        <div className="grid max-h-44 gap-2 overflow-y-auto rounded-md border p-3 sm:grid-cols-2">
                            {teams.map((team) => (
                                <Label key={team.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 hover:bg-muted">
                                    <Checkbox
                                        checked={data.team_ids.includes(team.id)}
                                        onCheckedChange={(checked) => toggleTeam(team.id, checked === true)}
                                    />
                                    <span className="truncate">{team.name}</span>
                                </Label>
                            ))}
                        </div>
                        <InputError message={(errors as Record<string, string>).team_ids} />
                    </fieldset>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className={field}>
                            <Label htmlFor="fixture-legs">Veces que se enfrentan</Label>
                            <Input id="fixture-legs" type="number" min={1} max={4} value={data.legs} onChange={(e) => setData('legs', Number(e.target.value))} />
                            <p className="text-muted-foreground text-xs">1 = una vuelta, 2 = ida y vuelta.</p>
                            <InputError message={errors.legs} />
                        </div>
                        <div className={field}>
                            <Label htmlFor="fixture-start">Fecha de la primera jornada</Label>
                            <Input id="fixture-start" type="date" value={data.start_date} onChange={(e) => setData('start_date', e.target.value)} />
                            <InputError message={errors.start_date} />
                        </div>
                        <div className={field}>
                            <Label htmlFor="fixture-time">Hora del primer partido</Label>
                            <Input id="fixture-time" type="time" value={data.first_kickoff} onChange={(e) => setData('first_kickoff', e.target.value)} />
                            <InputError message={errors.first_kickoff} />
                        </div>
                        <div className={field}>
                            <Label htmlFor="fixture-gap">Minutos entre partidos</Label>
                            <Input id="fixture-gap" type="number" min={15} step={15} value={data.minutes_between_matches} onChange={(e) => setData('minutes_between_matches', Number(e.target.value))} />
                            <InputError message={errors.minutes_between_matches} />
                        </div>
                        <div className={field}>
                            <Label htmlFor="fixture-days">Días entre jornadas</Label>
                            <Input id="fixture-days" type="number" min={1} value={data.days_between_rounds} onChange={(e) => setData('days_between_rounds', Number(e.target.value))} />
                            <InputError message={errors.days_between_rounds} />
                        </div>
                        <div className={field}>
                            <Label htmlFor="fixture-venue">Cancha o sede</Label>
                            <Input id="fixture-venue" value={data.venue} onChange={(e) => setData('venue', e.target.value)} placeholder="Opcional" />
                            <InputError message={errors.venue} />
                        </div>
                    </div>

                    </> : (
                        <div className="grid gap-3">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <h3 className="text-sm font-medium">Partidos manuales ({data.matches.length})</h3>
                                    <p className="text-muted-foreground text-xs">Indica jornada, equipos, fecha, hora y sede para cada partido.</p>
                                </div>
                                <Button type="button" variant="outline" size="sm" onClick={addManualMatch}>
                                    <Plus className="size-4" /> Agregar partido
                                </Button>
                            </div>

                            {data.matches.length === 0 && (
                                <button type="button" onClick={addManualMatch} className="text-muted-foreground rounded-md border border-dashed p-6 text-sm hover:bg-muted">
                                    Todavía no hay partidos. Haz clic para agregar el primero.
                                </button>
                            )}

                            <div className="grid max-h-[45vh] gap-3 overflow-y-auto pr-1">
                                {data.matches.map((match, index) => (
                                    <div key={index} className="grid gap-3 rounded-md border p-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm font-semibold">Partido {index + 1}</span>
                                            <Button type="button" variant="ghost" size="icon" onClick={() => setData('matches', data.matches.filter((_, i) => i !== index))} aria-label={`Eliminar partido ${index + 1}`}>
                                                <Trash2 className="size-4 text-destructive" />
                                            </Button>
                                        </div>
                                        <div className="grid gap-3 sm:grid-cols-3">
                                            <div className={field}>
                                                <Label>Jornada</Label>
                                                <Input type="number" min={1} value={match.round} onChange={(e) => updateManualMatch(index, 'round', Number(e.target.value))} />
                                            </div>
                                            <div className={field}>
                                                <Label>Equipo local</Label>
                                                <select className="h-10 rounded-md border bg-background px-3 text-sm" value={match.home_team_id} onChange={(e) => updateManualMatch(index, 'home_team_id', Number(e.target.value))}>
                                                    {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                                                </select>
                                            </div>
                                            <div className={field}>
                                                <Label>Equipo visitante</Label>
                                                <select className="h-10 rounded-md border bg-background px-3 text-sm" value={match.away_team_id} onChange={(e) => updateManualMatch(index, 'away_team_id', Number(e.target.value))}>
                                                    {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                                                </select>
                                            </div>
                                        </div>
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <div className={field}>
                                                <Label>Fecha y hora</Label>
                                                <Input type="datetime-local" value={match.scheduled_at} onChange={(e) => updateManualMatch(index, 'scheduled_at', e.target.value)} />
                                            </div>
                                            <div className={field}>
                                                <Label>Sede</Label>
                                                <Input value={match.venue} onChange={(e) => updateManualMatch(index, 'venue', e.target.value)} placeholder="Opcional" />
                                            </div>
                                        </div>
                                        <InputError message={(errors as Record<string, string>)[`matches.${index}.away_team_id`]} />
                                    </div>
                                ))}
                            </div>
                            <InputError message={(errors as Record<string, string>).matches} />
                        </div>
                    )}

                    <InputError message={(errors as Record<string, string>).fixture} />

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
                        <Button type="submit" disabled={processing || (data.mode === 'automatic' ? data.team_ids.length < 2 : data.matches.length < 1)}>
                            {processing
                                ? 'Guardando…'
                                : data.mode === 'manual' && tournament.has_fixture
                                  ? 'Agregar al calendario'
                                  : tournament.has_fixture
                                    ? 'Confirmar y regenerar'
                                    : 'Generar calendario'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
