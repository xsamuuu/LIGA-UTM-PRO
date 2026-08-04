<?php

namespace App\Http\Controllers;

use App\Models\Tournament;
use App\Services\StandingsCalculator;
use App\Services\TournamentStatistics;
use Inertia\Inertia;
use Inertia\Response;

/**
 * RF-07: consulta pública de calendarios, resultados y estadísticas.
 * No requiere autenticación: cualquier espectador puede seguir el torneo.
 */
class PublicTournamentController extends Controller
{
    public function index(): Response
    {
        $tournaments = Tournament::query()
            ->where('status', '!=', 'draft')
            ->withCount('teams')
            ->orderByDesc('start_date')
            ->get()
            ->map(fn (Tournament $tournament) => [
                'name' => $tournament->name,
                'slug' => $tournament->slug,
                'location' => $tournament->location,
                'start_date' => $tournament->start_date?->format('d/m/Y'),
                'status' => $tournament->status,
                'status_label' => $tournament->statusLabel(),
                'teams_count' => $tournament->teams_count,
            ]);

        return Inertia::render('welcome', [
            'tournaments' => $tournaments,
            'spotlight' => $this->spotlight(),
        ]);
    }

    /**
     * Torneo destacado de la portada: la última jornada con resultados y el
     * podio actual. Es el contenido que abre la página, no un texto de relleno.
     *
     * @return array<string, mixed>|null
     */
    private function spotlight(): ?array
    {
        $tournament = Tournament::query()
            ->whereIn('status', ['in_progress', 'scheduled', 'finished'])
            ->orderByRaw("CASE status WHEN 'in_progress' THEN 1 WHEN 'scheduled' THEN 2 ELSE 3 END")
            ->orderByDesc('start_date')
            ->first();

        if (! $tournament) {
            return null;
        }

        $lastRound = $tournament->matches()->played()->max('round');

        $matches = $lastRound
            ? $tournament->matches()
                ->played()
                ->where('round', $lastRound)
                ->with(['homeTeam:id,name,short_name,color', 'awayTeam:id,name,short_name,color'])
                ->get()
            : collect();

        return [
            'name' => $tournament->name,
            'slug' => $tournament->slug,
            'location' => $tournament->location,
            'status_label' => $tournament->statusLabel(),
            'round' => $lastRound ? (int) $lastRound : null,
            'results' => $matches->map(fn ($match) => [
                'id' => $match->id,
                'home' => $match->homeTeam->short_name ?: $match->homeTeam->name,
                'away' => $match->awayTeam->short_name ?: $match->awayTeam->name,
                'home_full' => $match->homeTeam->name,
                'away_full' => $match->awayTeam->name,
                'home_score' => $match->home_score,
                'away_score' => $match->away_score,
            ]),
            'podium' => array_slice(app(StandingsCalculator::class)->calculate($tournament), 0, 3),
        ];
    }

    public function show(Tournament $tournament, StandingsCalculator $standings, TournamentStatistics $statistics): Response
    {
        $matches = $tournament->matches()
            ->with(['homeTeam:id,name,short_name', 'awayTeam:id,name,short_name'])
            ->get();

        return Inertia::render('public/tournament', [
            'tournament' => [
                'name' => $tournament->name,
                'slug' => $tournament->slug,
                'description' => $tournament->description,
                'location' => $tournament->location,
                'start_date' => $tournament->start_date?->format('d/m/Y'),
                'end_date' => $tournament->end_date?->format('d/m/Y'),
                'status_label' => $tournament->statusLabel(),
            ],
            'standings' => $standings->calculate($tournament),
            'summary' => $statistics->summary($tournament),
            'scorers' => $statistics->topScorers($tournament, 10),
            'rounds' => $matches
                ->map(fn ($match) => [
                    'id' => $match->id,
                    'round' => $match->round,
                    'home' => $match->homeTeam->name,
                    'away' => $match->awayTeam->name,
                    'home_initials' => $match->homeTeam->initials(),
                    'away_initials' => $match->awayTeam->initials(),
                    'home_score' => $match->home_score,
                    'away_score' => $match->away_score,
                    'is_played' => $match->isPlayed(),
                    'extra_time' => $match->extra_time,
                    'status' => $match->status,
                    'scheduled_at' => $match->scheduled_at?->format('d/m/Y H:i'),
                    'venue' => $match->venue,
                ])
                ->groupBy('round')
                ->map(fn ($group, $round) => ['round' => (int) $round, 'matches' => $group->values()])
                ->values(),
        ]);
    }
}
