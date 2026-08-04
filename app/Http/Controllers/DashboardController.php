<?php

namespace App\Http\Controllers;

use App\Models\GameMatch;
use App\Models\Player;
use App\Models\Team;
use App\Models\Tournament;
use App\Services\StandingsCalculator;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(StandingsCalculator $standings): Response
    {
        // El torneo activo más reciente es el que se muestra destacado.
        $active = Tournament::query()
            ->whereIn('status', ['in_progress', 'scheduled'])
            ->orderByDesc('start_date')
            ->first() ?? Tournament::orderByDesc('start_date')->first();

        return Inertia::render('dashboard', [
            'metrics' => [
                'tournaments' => Tournament::count(),
                'teams' => Team::count(),
                'players' => Player::count(),
                'matches_played' => GameMatch::played()->count(),
                'matches_pending' => GameMatch::pending()->count(),
            ],
            'active_tournament' => $active ? [
                'id' => $active->id,
                'name' => $active->name,
                'slug' => $active->slug,
                'status_label' => $active->statusLabel(),
                'teams_count' => $active->teams()->count(),
                'leaders' => array_slice($standings->calculate($active), 0, 5),
            ] : null,
            'recent_results' => GameMatch::query()
                ->played()
                ->with(['homeTeam:id,name', 'awayTeam:id,name', 'tournament:id,name'])
                ->orderByDesc('scheduled_at')
                ->limit(5)
                ->get()
                ->map(fn (GameMatch $match) => [
                    'id' => $match->id,
                    'tournament' => $match->tournament->name,
                    'home' => $match->homeTeam->name,
                    'away' => $match->awayTeam->name,
                    'score' => $match->scoreline(),
                    'date' => $match->scheduled_at?->format('d/m/Y'),
                ]),
            'next_matches' => GameMatch::query()
                ->pending()
                ->with(['homeTeam:id,name', 'awayTeam:id,name', 'tournament:id,name'])
                ->orderBy('scheduled_at')
                ->limit(5)
                ->get()
                ->map(fn (GameMatch $match) => [
                    'id' => $match->id,
                    'tournament' => $match->tournament->name,
                    'tournament_id' => $match->tournament_id,
                    'home' => $match->homeTeam->name,
                    'away' => $match->awayTeam->name,
                    'round' => $match->round,
                    'date' => $match->scheduled_at?->format('d/m/Y H:i'),
                ]),
        ]);
    }
}
