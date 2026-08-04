<?php

namespace App\Services;

use App\Models\MatchEvent;
use App\Models\Tournament;
use Illuminate\Support\Facades\DB;

/**
 * RF-07 y RF-08: estadísticas agregadas del torneo para consultas y reportes.
 */
class TournamentStatistics
{
    /**
     * Resumen general del torneo.
     *
     * @return array<string, int|float>
     */
    public function summary(Tournament $tournament): array
    {
        $played = $tournament->matches()->played()->get(['home_score', 'away_score']);
        $totalGoals = $played->sum(fn ($m) => $m->home_score + $m->away_score);

        return [
            'teams' => $tournament->teams()->count(),
            'players' => $tournament->players()->count(),
            'matches_total' => $tournament->matches()->count(),
            'matches_played' => $played->count(),
            'matches_pending' => $tournament->matches()->pending()->count(),
            'rounds' => (int) $tournament->matches()->max('round'),
            'goals' => $totalGoals,
            'goals_average' => $played->count() > 0 ? round($totalGoals / $played->count(), 2) : 0,
            'home_wins' => $played->filter(fn ($m) => $m->home_score > $m->away_score)->count(),
            'away_wins' => $played->filter(fn ($m) => $m->away_score > $m->home_score)->count(),
            'draws' => $played->filter(fn ($m) => $m->home_score === $m->away_score)->count(),
            'clean_sheets' => $played->filter(fn ($m) => $m->home_score === 0 || $m->away_score === 0)->count(),
        ];
    }

    /**
     * Tabla de goleadores del torneo.
     *
     * @return array<int, array<string, mixed>>
     */
    public function topScorers(Tournament $tournament, int $limit = 10): array
    {
        return $this->eventRanking($tournament, ['goal'], $limit);
    }

    /**
     * Jugadores con más tarjetas (amarillas y rojas ponderadas por gravedad).
     *
     * @return array<int, array<string, mixed>>
     */
    public function disciplinary(Tournament $tournament, int $limit = 10): array
    {
        return MatchEvent::query()
            ->join('matches', 'match_events.match_id', '=', 'matches.id')
            ->join('players', 'match_events.player_id', '=', 'players.id')
            ->join('teams', 'match_events.team_id', '=', 'teams.id')
            ->where('matches.tournament_id', $tournament->id)
            ->whereIn('match_events.type', ['yellow_card', 'red_card'])
            ->groupBy('players.id', 'players.first_name', 'players.last_name', 'teams.name')
            ->orderByRaw('SUM(CASE WHEN match_events.type = \'red_card\' THEN 1 ELSE 0 END) DESC')
            ->orderByRaw('SUM(CASE WHEN match_events.type = \'yellow_card\' THEN 1 ELSE 0 END) DESC')
            ->orderBy('players.last_name')
            ->limit($limit)
            ->get([
                'players.id as player_id',
                'players.first_name',
                'players.last_name',
                'teams.name as team',
                DB::raw("SUM(CASE WHEN match_events.type = 'yellow_card' THEN 1 ELSE 0 END) as yellow_cards"),
                DB::raw("SUM(CASE WHEN match_events.type = 'red_card' THEN 1 ELSE 0 END) as red_cards"),
            ])
            ->map(fn ($row) => [
                'player_id' => (int) $row->player_id,
                'player' => trim("{$row->first_name} {$row->last_name}"),
                'team' => $row->team,
                'yellow_cards' => (int) $row->yellow_cards,
                'red_cards' => (int) $row->red_cards,
            ])
            ->all();
    }

    /**
     * Ranking de jugadores por tipo de evento.
     *
     * @param  array<int, string>  $types
     * @return array<int, array<string, mixed>>
     */
    private function eventRanking(Tournament $tournament, array $types, int $limit): array
    {
        return MatchEvent::query()
            ->join('matches', 'match_events.match_id', '=', 'matches.id')
            ->join('players', 'match_events.player_id', '=', 'players.id')
            ->join('teams', 'match_events.team_id', '=', 'teams.id')
            ->where('matches.tournament_id', $tournament->id)
            ->whereIn('match_events.type', $types)
            ->groupBy('players.id', 'players.first_name', 'players.last_name', 'players.jersey_number', 'teams.name')
            ->orderByDesc('total')
            ->orderBy('players.last_name')
            ->limit($limit)
            ->get([
                'players.id as player_id',
                'players.first_name',
                'players.last_name',
                'players.jersey_number',
                'teams.name as team',
                DB::raw('COUNT(*) as total'),
            ])
            ->map(fn ($row) => [
                'player_id' => (int) $row->player_id,
                'player' => trim("{$row->first_name} {$row->last_name}"),
                'jersey_number' => (int) $row->jersey_number,
                'team' => $row->team,
                'total' => (int) $row->total,
            ])
            ->all();
    }
}
