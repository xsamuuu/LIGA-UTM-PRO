import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type FormDataConvertible } from '@inertiajs/core';
import { Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';

export interface TournamentFormValues {
    name: string;
    description: string;
    location: string;
    start_date: string;
    end_date: string;
    legs: number;
    points_win: number;
    points_draw: number;
    points_loss: number;
    status: string;
    [key: string]: FormDataConvertible;
}

interface TournamentFormProps {
    initial: TournamentFormValues;
    action: string;
    method: 'post' | 'put';
    submitLabel: string;
    cancelHref: string;
}

const statuses = [
    { value: 'draft', label: 'Borrador' },
    { value: 'scheduled', label: 'Calendario generado' },
    { value: 'in_progress', label: 'En curso' },
    { value: 'finished', label: 'Finalizado' },
];

/**
 * Formulario compartido por la creación y la edición de torneos (RF-02).
 */
export function TournamentForm({ initial, action, method, submitLabel, cancelHref }: TournamentFormProps) {
    const { data, setData, post, put, processing, errors } = useForm<TournamentFormValues>(initial);

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        method === 'post' ? post(action) : put(action);
    };

    return (
        <form onSubmit={submit} className="bg-card border-border flex max-w-3xl flex-col gap-5 rounded-md border p-5">
            <div className="grid gap-2">
                <Label htmlFor="name">Nombre del torneo</Label>
                <Input id="name" value={data.name} onChange={(e) => setData('name', e.target.value)} required autoFocus />
                <InputError message={errors.name} />
            </div>

            <div className="grid gap-2">
                <Label htmlFor="description">Descripción</Label>
                <textarea
                    id="description"
                    value={data.description}
                    onChange={(e) => setData('description', e.target.value)}
                    rows={3}
                    className="border-input bg-background focus-visible:ring-ring w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
                />
                <InputError message={errors.description} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                    <Label htmlFor="location">Sede</Label>
                    <Input id="location" value={data.location} onChange={(e) => setData('location', e.target.value)} placeholder="Estadio, ciudad" />
                    <InputError message={errors.location} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="status">Estado</Label>
                    <select
                        id="status"
                        value={data.status}
                        onChange={(e) => setData('status', e.target.value)}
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
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
                <div className="grid gap-2">
                    <Label htmlFor="start_date">Fecha de inicio</Label>
                    <Input id="start_date" type="date" value={data.start_date} onChange={(e) => setData('start_date', e.target.value)} required />
                    <InputError message={errors.start_date} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="end_date">Fecha de fin</Label>
                    <Input id="end_date" type="date" value={data.end_date} onChange={(e) => setData('end_date', e.target.value)} />
                    <InputError message={errors.end_date} />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="legs">Vueltas</Label>
                    <select
                        id="legs"
                        value={data.legs}
                        onChange={(e) => setData('legs', Number(e.target.value))}
                        className="border-input bg-background focus-visible:ring-ring h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
                    >
                        <option value={1}>Una vuelta</option>
                        <option value={2}>Ida y vuelta</option>
                    </select>
                    <InputError message={errors.legs} />
                </div>
            </div>

            <fieldset className="border-border rounded-md border p-4">
                <legend className="text-muted-foreground px-1 text-[11px] font-semibold tracking-[0.14em] uppercase">Sistema de puntuación</legend>
                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="grid gap-2">
                        <Label htmlFor="points_win">Victoria</Label>
                        <Input
                            id="points_win"
                            type="number"
                            min={0}
                            max={10}
                            value={data.points_win}
                            onChange={(e) => setData('points_win', Number(e.target.value))}
                        />
                        <InputError message={errors.points_win} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="points_draw">Empate</Label>
                        <Input
                            id="points_draw"
                            type="number"
                            min={0}
                            max={10}
                            value={data.points_draw}
                            onChange={(e) => setData('points_draw', Number(e.target.value))}
                        />
                        <InputError message={errors.points_draw} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="points_loss">Derrota</Label>
                        <Input
                            id="points_loss"
                            type="number"
                            min={0}
                            max={10}
                            value={data.points_loss}
                            onChange={(e) => setData('points_loss', Number(e.target.value))}
                        />
                        <InputError message={errors.points_loss} />
                    </div>
                </div>
            </fieldset>

            <div className="flex items-center gap-3">
                <Button type="submit" disabled={processing}>
                    {submitLabel}
                </Button>
                <Button type="button" variant="ghost" asChild>
                    <Link href={cancelHref}>Cancelar</Link>
                </Button>
            </div>
        </form>
    );
}
