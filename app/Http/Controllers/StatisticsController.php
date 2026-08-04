<?php

namespace App\Http\Controllers;

use App\Models\Tournament;
use App\Services\StandingsCalculator;
use App\Services\TournamentStatistics;
use Inertia\Inertia;
use Inertia\Response;

/**
 * RF-07: consulta de estadísticas del torneo.
 */
class StatisticsController extends Controller
{
    public function index(Tournament $tournament, TournamentStatistics $statistics, StandingsCalculator $standings): Response
    {
        $table = $standings->calculate($tournament);

        return Inertia::render('statistics/index', [
            'tournament' => [
                'id' => $tournament->id,
                'name' => $tournament->name,
                'status_label' => $tournament->statusLabel(),
            ],
            'summary' => $statistics->summary($tournament),
            'scorers' => $statistics->topScorers($tournament),
            'discipline' => $statistics->disciplinary($tournament),
            'best_attack' => collect($table)->sortByDesc('goals_for')->take(5)->values(),
            'best_defense' => collect($table)->sortBy('goals_against')->take(5)->values(),
        ]);
    }
}
