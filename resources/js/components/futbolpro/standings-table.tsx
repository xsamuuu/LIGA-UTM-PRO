import { TeamCrest } from '@/components/futbolpro/team-crest';
import { cn } from '@/lib/utils';
import { type FormResult, type StandingRow } from '@/types';

interface StandingsTableProps {
    rows: StandingRow[];
    /** Muestra la racha de los últimos cinco partidos. */
    showForm?: boolean;
}

const formStyles: Record<FormResult, string> = {
    G: 'bg-turf text-white',
    E: 'bg-card-yellow text-pitch',
    P: 'bg-card-red text-white',
};

const formTitles: Record<FormResult, string> = {
    G: 'Ganó',
    E: 'Empató',
    P: 'Perdió',
};

/**
 * Tabla de posiciones (RF-06). Cada fila se lee como un marcador: la posición
 * en cifras condensadas, la franja del color del equipo y los puntos al final.
 */
export function StandingsTable({ rows, showForm = true }: StandingsTableProps) {
    if (rows.length === 0) {
        return (
            <p className="text-muted-foreground border-border rounded-md border border-dashed px-4 py-10 text-center text-sm">
                La tabla se llena sola en cuanto se registre el primer resultado.
            </p>
        );
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[38rem] border-separate border-spacing-y-1 text-sm">
                <thead>
                    <tr className="text-muted-foreground text-[11px] tracking-[0.12em] uppercase">
                        <th scope="col" className="w-10 px-2 pb-2 text-left font-semibold">
                            Pos
                        </th>
                        <th scope="col" className="px-2 pb-2 text-left font-semibold">
                            Equipo
                        </th>
                        <th scope="col" className="w-10 pb-2 text-center font-semibold">
                            PJ
                        </th>
                        <th scope="col" className="hidden w-10 pb-2 text-center font-semibold sm:table-cell">
                            G
                        </th>
                        <th scope="col" className="hidden w-10 pb-2 text-center font-semibold sm:table-cell">
                            E
                        </th>
                        <th scope="col" className="hidden w-10 pb-2 text-center font-semibold sm:table-cell">
                            P
                        </th>
                        <th scope="col" className="hidden w-10 pb-2 text-center font-semibold md:table-cell">
                            GF
                        </th>
                        <th scope="col" className="hidden w-10 pb-2 text-center font-semibold md:table-cell">
                            GC
                        </th>
                        <th scope="col" className="w-12 pb-2 text-center font-semibold">
                            DG
                        </th>
                        {showForm && (
                            <th scope="col" className="hidden w-32 pb-2 text-center font-semibold lg:table-cell">
                                Racha
                            </th>
                        )}
                        <th scope="col" className="w-14 pb-2 text-center font-semibold">
                            Pts
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr
                            key={row.team_id}
                            className={cn(
                                'bg-card shadow-[0_1px_0_0_var(--color-border)]',
                                // El puntero se destaca porque encabeza el torneo.
                                row.position === 1 && 'bg-primary/[0.06]',
                            )}
                        >
                            <td
                                className="rounded-l-md border-l-[3px] px-2 py-2 text-center"
                                style={{ borderLeftColor: row.color ?? 'var(--color-turf-deep)' }}
                            >
                                <span className="font-display text-xl leading-none font-semibold">{row.position}</span>
                            </td>
                            <td className="px-2 py-2">
                                <div className="flex items-center gap-2">
                                    <TeamCrest initials={row.initials} color={row.color} size="sm" />
                                    <span className="font-medium">{row.team}</span>
                                </div>
                            </td>
                            <td className="tabular text-center">{row.played}</td>
                            <td className="tabular hidden text-center sm:table-cell">{row.won}</td>
                            <td className="tabular hidden text-center sm:table-cell">{row.drawn}</td>
                            <td className="tabular hidden text-center sm:table-cell">{row.lost}</td>
                            <td className="tabular hidden text-center md:table-cell">{row.goals_for}</td>
                            <td className="tabular hidden text-center md:table-cell">{row.goals_against}</td>
                            <td className="tabular text-center">
                                {row.goal_difference > 0 ? '+' : ''}
                                {row.goal_difference}
                            </td>
                            {showForm && (
                                <td className="hidden px-2 lg:table-cell">
                                    <div className="flex items-center justify-center gap-1">
                                        {row.form.length === 0 && <span className="text-muted-foreground text-xs">—</span>}
                                        {row.form.map((result, index) => (
                                            <span
                                                key={index}
                                                title={formTitles[result]}
                                                className={cn(
                                                    'font-display flex size-5 items-center justify-center rounded-[2px] text-[11px] font-semibold',
                                                    formStyles[result],
                                                )}
                                            >
                                                {result}
                                            </span>
                                        ))}
                                    </div>
                                </td>
                            )}
                            <td className="rounded-r-md px-2 text-center">
                                <span className="font-display text-xl leading-none font-bold">{row.points}</span>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
