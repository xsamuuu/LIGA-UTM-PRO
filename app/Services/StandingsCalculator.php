<?php

namespace App\Services;

use App\Models\GameMatch;
use App\Models\Tournament;
use Illuminate\Support\Collection;

/**
 * RF-06: cálculo automático de la tabla de posiciones.
 *
 * La tabla no se almacena: se deriva siempre de los partidos jugados, de modo
 * que corregir un resultado actualiza las posiciones sin datos duplicados.
 *
 * Criterios de desempate, en orden:
 *   1. Puntos
 *   2. Diferencia de goles
 *   3. Goles a favor
 *   4. Enfrentamiento directo (solo cuando empatan exactamente dos equipos)
 *   5. Menor cantidad de goles en contra
 *   6. Orden alfabético
 */
class StandingsCalculator
{
    /**
     * @return array<int, array<string, mixed>>
     */
    public function calculate(Tournament $tournament): array
    {
        // Cuando hay calendario, la tabla contiene únicamente a los equipos
        // participantes. Así un eliminado/excluido no aparece con cero puntos.
        $participantIds = $tournament->matches()
            ->reorder()
            ->get(['home_team_id', 'away_team_id'])
            ->flatMap(fn ($match) => [$match->home_team_id, $match->away_team_id])
            ->unique()
            ->values();

        $teams = $tournament->teams()
            ->when($participantIds->isNotEmpty(), fn ($query) => $query->whereKey($participantIds))
            ->get();

        if ($teams->isEmpty()) {
            return [];
        }

        // reorder() descarta el orden por jornada de la relación: la racha se
        // arma con la fecha real de disputa, que es la que percibe el hincha
        // cuando un partido se aplaza.
        $matches = $tournament->matches()->played()->reorder('scheduled_at')->orderBy('id')->get();

        $rows = $teams->mapWithKeys(fn ($team) => [$team->id => [
            'team_id' => $team->id,
            'team' => $team->name,
            'short_name' => $team->short_name,
            'initials' => $team->initials(),
            'color' => $team->color,
            'played' => 0,
            'won' => 0,
            'drawn' => 0,
            'lost' => 0,
            'goals_for' => 0,
            'goals_against' => 0,
            'goal_difference' => 0,
            'points' => 0,
            'form' => [],
        ]])->all();

        foreach ($matches as $match) {
            if (! isset($rows[$match->home_team_id], $rows[$match->away_team_id])) {
                continue;
            }

            $this->applyResult($rows[$match->home_team_id], $match->home_score, $match->away_score, $tournament);
            $this->applyResult($rows[$match->away_team_id], $match->away_score, $match->home_score, $tournament);
        }

        $ordered = $this->sortRows(collect($rows)->values(), $matches);

        return $ordered->values()->map(function (array $row, int $index) {
            $row['position'] = $index + 1;
            // Solo interesan los últimos cinco partidos para la racha.
            $row['form'] = array_slice($row['form'], -5);

            return $row;
        })->all();
    }

    /**
     * Acumula un resultado sobre la fila del equipo.
     *
     * @param  array<string, mixed>  $row
     */
    private function applyResult(array &$row, int $scored, int $conceded, Tournament $tournament): void
    {
        $row['played']++;
        $row['goals_for'] += $scored;
        $row['goals_against'] += $conceded;
        $row['goal_difference'] = $row['goals_for'] - $row['goals_against'];

        if ($scored > $conceded) {
            $row['won']++;
            $row['points'] += $tournament->points_win;
            $row['form'][] = 'G';
        } elseif ($scored === $conceded) {
            $row['drawn']++;
            $row['points'] += $tournament->points_draw;
            $row['form'][] = 'E';
        } else {
            $row['lost']++;
            $row['points'] += $tournament->points_loss;
            $row['form'][] = 'P';
        }
    }

    /**
     * @param  Collection<int, array<string, mixed>>  $rows
     * @param  Collection<int, GameMatch>  $matches
     * @return Collection<int, array<string, mixed>>
     */
    private function sortRows(Collection $rows, Collection $matches): Collection
    {
        return $rows->sort(function (array $a, array $b) use ($rows, $matches) {
            foreach (['points', 'goal_difference', 'goals_for'] as $criterion) {
                if ($a[$criterion] !== $b[$criterion]) {
                    return $b[$criterion] <=> $a[$criterion];
                }
            }

            // El enfrentamiento directo solo se aplica cuando el empate es
            // entre dos equipos: con tres o más el criterio no es transitivo.
            $tiedCount = $rows->where('points', $a['points'])
                ->where('goal_difference', $a['goal_difference'])
                ->where('goals_for', $a['goals_for'])
                ->count();

            if ($tiedCount === 2) {
                $headToHead = $this->headToHead($matches, $a['team_id'], $b['team_id']);

                if ($headToHead !== 0) {
                    return $headToHead;
                }
            }

            if ($a['goals_against'] !== $b['goals_against']) {
                return $a['goals_against'] <=> $b['goals_against'];
            }

            return strcasecmp($a['team'], $b['team']);
        })->values();
    }

    /**
     * Compara dos equipos por los partidos jugados entre sí.
     * Devuelve un valor negativo si $teamA quedó por delante.
     *
     * @param  Collection<int, GameMatch>  $matches
     */
    private function headToHead(Collection $matches, int $teamA, int $teamB): int
    {
        $pointsA = 0;
        $pointsB = 0;
        $goalsA = 0;
        $goalsB = 0;

        $direct = $matches->filter(fn (GameMatch $m) => in_array($m->home_team_id, [$teamA, $teamB], true)
            && in_array($m->away_team_id, [$teamA, $teamB], true));

        foreach ($direct as $match) {
            $isHomeA = $match->home_team_id === $teamA;
            $scoredA = $isHomeA ? $match->home_score : $match->away_score;
            $scoredB = $isHomeA ? $match->away_score : $match->home_score;

            $goalsA += $scoredA;
            $goalsB += $scoredB;

            if ($scoredA > $scoredB) {
                $pointsA += 3;
            } elseif ($scoredA < $scoredB) {
                $pointsB += 3;
            } else {
                $pointsA++;
                $pointsB++;
            }
        }

        if ($pointsA !== $pointsB) {
            return $pointsB <=> $pointsA;
        }

        // Empate en puntos directos: decide el balance de goles entre ambos.
        return $goalsB <=> $goalsA;
    }
}
