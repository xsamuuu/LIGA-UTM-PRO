<?php

namespace App\Http\Controllers;

use App\Http\Requests\MatchResultRequest;
use App\Models\GameMatch;
use App\Models\Tournament;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * RF-05: registro de resultados.
 * RF-07: consulta del calendario y los resultados.
 */
class MatchController extends Controller
{
    public function index(Tournament $tournament): Response
    {
        $matches = $tournament->matches()
            ->with(['homeTeam:id,name,short_name,color', 'awayTeam:id,name,short_name,color'])
            ->get()
            ->map(fn (GameMatch $match) => $this->matchPayload($match))
            ->groupBy('round')
            ->map(fn ($group, $round) => [
                'round' => (int) $round,
                'matches' => $group->values(),
            ])
            ->values();

        return Inertia::render('matches/index', [
            'tournament' => [
                'id' => $tournament->id,
                'name' => $tournament->name,
                'status' => $tournament->status,
                'has_fixture' => $matches->isNotEmpty(),
                'teams_count' => $tournament->teams()->count(),
                'start_date' => $tournament->start_date?->toDateString(),
                'legs' => $tournament->legs,
                'location' => $tournament->location,
            ],
            'teams' => $tournament->teams()->get(['id', 'name']),
            'rounds' => $matches,
        ]);
    }

    public function edit(Tournament $tournament, GameMatch $match): Response
    {
        abort_unless($match->tournament_id === $tournament->id, 404);

        $match->load([
            'homeTeam.players',
            'awayTeam.players',
            'events',
        ]);

        return Inertia::render('matches/edit', [
            'tournament' => [
                'id' => $tournament->id,
                'name' => $tournament->name,
            ],
            'match' => [
                'id' => $match->id,
                'round' => $match->round,
                'home_team' => ['id' => $match->home_team_id, 'name' => $match->homeTeam->name],
                'away_team' => ['id' => $match->away_team_id, 'name' => $match->awayTeam->name],
                'home_score' => $match->home_score,
                'away_score' => $match->away_score,
                'status' => $match->status,
                'extra_time' => $match->extra_time,
                'venue' => $match->venue,
                'notes' => $match->notes,
                'scheduled_at' => $match->scheduled_at?->format('d/m/Y H:i'),
                'events' => $match->events->map(fn ($event) => [
                    'player_id' => $event->player_id,
                    'type' => $event->type,
                    'minute' => $event->minute,
                ]),
            ],
            'squads' => [
                [
                    'team_id' => $match->home_team_id,
                    'team' => $match->homeTeam->name,
                    'players' => $match->homeTeam->players->map(fn ($p) => [
                        'id' => $p->id,
                        'label' => "#{$p->jersey_number} {$p->full_name}",
                    ]),
                ],
                [
                    'team_id' => $match->away_team_id,
                    'team' => $match->awayTeam->name,
                    'players' => $match->awayTeam->players->map(fn ($p) => [
                        'id' => $p->id,
                        'label' => "#{$p->jersey_number} {$p->full_name}",
                    ]),
                ],
            ],
        ]);
    }

    public function update(MatchResultRequest $request, Tournament $tournament, GameMatch $match): RedirectResponse
    {
        abort_unless($match->tournament_id === $tournament->id, 404);

        $data = $request->validated();
        $events = $data['events'] ?? [];
        unset($data['events']);

        DB::transaction(function () use ($match, $data, $events, $tournament) {
            $match->update($data);

            // Los eventos se reemplazan por completo para que corregir un
            // resultado no deje goles huérfanos de una versión anterior.
            $match->events()->delete();

            if ($events !== []) {
                $playerTeams = $match->homeTeam->players->pluck('team_id', 'id')
                    ->merge($match->awayTeam->players->pluck('team_id', 'id'));

                $rows = collect($events)
                    ->filter(fn ($event) => isset($playerTeams[$event['player_id']]))
                    ->map(fn ($event) => [
                        'match_id' => $match->id,
                        'player_id' => $event['player_id'],
                        'team_id' => $playerTeams[$event['player_id']],
                        'type' => $event['type'],
                        'minute' => $event['minute'] ?? null,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ])->all();

                if ($rows !== []) {
                    DB::table('match_events')->insert($rows);
                }
            }

            // El torneo pasa a «en curso» con el primer resultado y a
            // «finalizado» cuando ya no quedan partidos por jugar.
            if ($match->status === 'played' && $tournament->status === 'scheduled') {
                $tournament->update(['status' => 'in_progress']);
            }

            if ($tournament->matches()->pending()->doesntExist() && $tournament->matches()->exists()) {
                $tournament->update(['status' => 'finished']);
            } elseif ($tournament->status === 'finished') {
                $tournament->update(['status' => 'in_progress']);
            }
        });

        return redirect()
            ->route('tournaments.matches.index', $tournament)
            ->with('success', 'Resultado registrado. La tabla de posiciones se actualizó automáticamente.');
    }

    public function destroy(Tournament $tournament, GameMatch $match): RedirectResponse
    {
        abort_unless($match->tournament_id === $tournament->id, 404);

        $match->delete();

        if ($tournament->matches()->doesntExist()) {
            $tournament->update(['status' => 'draft']);
        } elseif ($tournament->matches()->played()->exists()) {
            $tournament->update(['status' => 'in_progress']);
        } else {
            $tournament->update(['status' => 'scheduled']);
        }

        return back()->with('success', 'Partido eliminado del calendario. Los demás partidos se conservaron.');
    }

    /**
     * @return array<string, mixed>
     */
    private function matchPayload(GameMatch $match): array
    {
        return [
            'id' => $match->id,
            'round' => $match->round,
            'home_team' => [
                'id' => $match->home_team_id,
                'name' => $match->homeTeam->name,
                'short_name' => $match->homeTeam->short_name,
                'color' => $match->homeTeam->color,
            ],
            'away_team' => [
                'id' => $match->away_team_id,
                'name' => $match->awayTeam->name,
                'short_name' => $match->awayTeam->short_name,
                'color' => $match->awayTeam->color,
            ],
            'home_score' => $match->home_score,
            'away_score' => $match->away_score,
            'status' => $match->status,
            'extra_time' => $match->extra_time,
            'scheduled_at' => $match->scheduled_at?->format('d/m/Y H:i'),
            'venue' => $match->venue,
            'is_played' => $match->isPlayed(),
        ];
    }
}
