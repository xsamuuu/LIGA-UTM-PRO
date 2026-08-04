<?php

namespace App\Http\Controllers;

use App\Models\Tournament;
use App\Services\StandingsCalculator;
use Inertia\Inertia;
use Inertia\Response;

/**
 * RF-06: tabla de posiciones calculada automáticamente.
 */
class StandingsController extends Controller
{
    public function index(Tournament $tournament, StandingsCalculator $calculator): Response
    {
        return Inertia::render('standings/index', [
            'tournament' => [
                'id' => $tournament->id,
                'name' => $tournament->name,
                'status_label' => $tournament->statusLabel(),
                'points_win' => $tournament->points_win,
                'points_draw' => $tournament->points_draw,
                'points_loss' => $tournament->points_loss,
            ],
            'standings' => $calculator->calculate($tournament),
        ]);
    }
}
