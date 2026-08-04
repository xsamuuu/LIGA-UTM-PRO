<?php

namespace App\Services;

use App\Models\GameMatch;
use App\Models\Tournament;
use DomainException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * RF-04: generación automática de los enfrentamientos del torneo.
 *
 * Usa el método del círculo (round-robin): todos contra todos, una vez por
 * vuelta. Con N equipos se obtienen N-1 jornadas si N es par, o N jornadas si
 * es impar (en cada jornada un equipo descansa).
 */
class FixtureGenerator
{
    /**
     * Días entre una jornada y la siguiente.
     */
    private const DAYS_BETWEEN_ROUNDS = 7;

    /**
     * Hora del primer partido de cada jornada y separación entre partidos.
     */
    private const FIRST_KICKOFF_HOUR = 15;

    private const HOURS_BETWEEN_MATCHES = 2;

    /**
     * Crea el calendario completo del torneo y devuelve el número de partidos.
     *
     * @throws DomainException si no hay equipos suficientes o ya existen
     *                         resultados registrados y no se fuerza el reemplazo.
     */
    public function generate(Tournament $tournament, bool $force = false, array $options = []): int
    {
        $teamIds = $options['team_ids'] ?? $tournament->teams()->pluck('id')->all();
        $teamIds = array_values(array_unique(array_map('intval', $teamIds)));
        $validTeamIds = $tournament->teams()->whereKey($teamIds)->pluck('id')->all();

        if (count($validTeamIds) !== count($teamIds)) {
            throw new DomainException('Uno de los equipos seleccionados no pertenece a este torneo.');
        }

        if (count($validTeamIds) < 2) {
            throw new DomainException('Selecciona al menos 2 equipos para generar el calendario.');
        }

        if (! $force && $tournament->matches()->played()->exists()) {
            throw new DomainException('El torneo ya tiene resultados registrados. Confirma el reemplazo para regenerar el calendario.');
        }

        $legs = (int) ($options['legs'] ?? $tournament->legs);
        $daysBetweenRounds = (int) ($options['days_between_rounds'] ?? self::DAYS_BETWEEN_ROUNDS);
        $minutesBetweenMatches = (int) ($options['minutes_between_matches'] ?? (self::HOURS_BETWEEN_MATCHES * 60));
        $startDate = $options['start_date'] ?? $tournament->start_date;
        $firstKickoff = $options['first_kickoff'] ?? sprintf('%02d:00', self::FIRST_KICKOFF_HOUR);
        $venue = array_key_exists('venue', $options) ? $options['venue'] : $tournament->location;
        $pairings = $this->roundRobin($validTeamIds, $legs);

        return DB::transaction(function () use ($tournament, $pairings, $startDate, $firstKickoff, $daysBetweenRounds, $minutesBetweenMatches, $venue) {
            // Regenerar sustituye el calendario anterior por completo.
            $tournament->matches()->delete();

            $kickoff = Carbon::parse($startDate)->startOfDay();
            [$hour, $minute] = array_map('intval', explode(':', $firstKickoff));
            $kickoff->setTime($hour, $minute);
            $rows = [];
            $now = now();

            foreach ($pairings as $roundIndex => $round) {
                $roundDate = $kickoff->copy()->addDays($roundIndex * $daysBetweenRounds);

                foreach ($round as $matchIndex => [$homeId, $awayId]) {
                    $rows[] = [
                        'tournament_id' => $tournament->id,
                        'round' => $roundIndex + 1,
                        'home_team_id' => $homeId,
                        'away_team_id' => $awayId,
                        'scheduled_at' => $roundDate->copy()->addMinutes($matchIndex * $minutesBetweenMatches),
                        'venue' => $venue,
                        'status' => 'scheduled',
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }
            }

            GameMatch::insert($rows);

            if ($tournament->status === 'draft') {
                $tournament->update(['status' => 'scheduled']);
            }

            return count($rows);
        });
    }

    /**
     * Crea un calendario definido partido por partido por el administrador.
     */
    public function generateManual(Tournament $tournament, array $matches, bool $force = false, bool $replace = true): int
    {
        if ($matches === []) {
            throw new DomainException('Agrega al menos un partido al calendario manual.');
        }

        if ($replace && ! $force && $tournament->matches()->played()->exists()) {
            throw new DomainException('El torneo ya tiene resultados registrados. Confirma el reemplazo para regenerar el calendario.');
        }

        $validTeamIds = $tournament->teams()->pluck('id')->map(fn ($id) => (int) $id)->all();
        $teamsByRound = [];
        $pairings = [];

        if (! $replace) {
            foreach ($tournament->matches()->get(['round', 'home_team_id', 'away_team_id']) as $existing) {
                $teamsByRound[$existing->round][$existing->home_team_id] = true;
                $teamsByRound[$existing->round][$existing->away_team_id] = true;
                $pairings["{$existing->round}-{$existing->home_team_id}-{$existing->away_team_id}"] = true;
            }
        }

        foreach ($matches as $index => $match) {
            $homeId = (int) $match['home_team_id'];
            $awayId = (int) $match['away_team_id'];
            $round = (int) $match['round'];

            if (! in_array($homeId, $validTeamIds, true) || ! in_array($awayId, $validTeamIds, true)) {
                throw new DomainException('Uno de los equipos del calendario manual no pertenece al torneo.');
            }

            if ($homeId === $awayId) {
                throw new DomainException('Un equipo no puede jugar contra sí mismo.');
            }

            if (isset($teamsByRound[$round][$homeId]) || isset($teamsByRound[$round][$awayId])) {
                throw new DomainException("Un equipo aparece más de una vez en la jornada {$round}.");
            }

            $pairKey = "{$round}-{$homeId}-{$awayId}";
            if (isset($pairings[$pairKey])) {
                throw new DomainException('Hay un partido repetido en la misma jornada.');
            }

            $teamsByRound[$round][$homeId] = true;
            $teamsByRound[$round][$awayId] = true;
            $pairings[$pairKey] = true;
        }

        return DB::transaction(function () use ($tournament, $matches, $replace) {
            if ($replace) {
                $tournament->matches()->delete();
            }
            $now = now();

            $rows = array_map(fn (array $match) => [
                'tournament_id' => $tournament->id,
                'round' => (int) $match['round'],
                'home_team_id' => (int) $match['home_team_id'],
                'away_team_id' => (int) $match['away_team_id'],
                'scheduled_at' => Carbon::parse($match['scheduled_at']),
                'venue' => $match['venue'] ?? $tournament->location,
                'status' => 'scheduled',
                'created_at' => $now,
                'updated_at' => $now,
            ], $matches);

            GameMatch::insert($rows);

            if ($tournament->status === 'draft') {
                $tournament->update(['status' => 'scheduled']);
            }

            return count($rows);
        });
    }

    /**
     * Devuelve las jornadas como arreglos de pares [localId, visitanteId].
     *
     * @param  array<int, int>  $teamIds
     * @return array<int, array<int, array{0: int, 1: int}>>
     */
    private function roundRobin(array $teamIds, int $legs): array
    {
        // Con un número impar de equipos se agrega un rival ficticio (null):
        // el equipo emparejado con él descansa esa jornada.
        if (count($teamIds) % 2 !== 0) {
            $teamIds[] = null;
        }

        $count = count($teamIds);
        $roundsPerLeg = $count - 1;
        $half = intdiv($count, 2);
        $rotation = $teamIds;
        $firstLeg = [];

        for ($round = 0; $round < $roundsPerLeg; $round++) {
            $matches = [];

            for ($i = 0; $i < $half; $i++) {
                $home = $rotation[$i];
                $away = $rotation[$count - 1 - $i];

                if ($home === null || $away === null) {
                    continue;
                }

                // Alternar la localía por jornada evita que un equipo juegue
                // siempre de local en la misma posición del cuadro.
                $matches[] = $round % 2 === 0 ? [$home, $away] : [$away, $home];
            }

            $firstLeg[] = $matches;

            // Rotación: el primer elemento queda fijo y el resto gira.
            $fixed = array_shift($rotation);
            $last = array_pop($rotation);
            array_unshift($rotation, $last);
            array_unshift($rotation, $fixed);
        }

        $schedule = $firstLeg;

        // Vueltas adicionales: mismos cruces con la localía invertida.
        for ($leg = 2; $leg <= max(1, $legs); $leg++) {
            foreach ($firstLeg as $matches) {
                $schedule[] = array_map(fn ($pair) => [$pair[1], $pair[0]], $matches);
            }
        }

        return $schedule;
    }
}
