<?php

namespace App\Http\Controllers;

use App\Http\Requests\TournamentRequest;
use App\Models\Tournament;
use App\Services\StandingsCalculator;
use App\Services\TournamentStatistics;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

/**
 * RF-02: creación, modificación y eliminación de torneos.
 */
class TournamentController extends Controller
{
    public function index(): Response
    {
        $tournaments = Tournament::query()
            ->withCount(['teams', 'matches'])
            ->orderByDesc('start_date')
            ->get()
            ->map(fn (Tournament $tournament) => [
                'id' => $tournament->id,
                'name' => $tournament->name,
                'slug' => $tournament->slug,
                'location' => $tournament->location,
                'start_date' => $tournament->start_date?->toDateString(),
                'end_date' => $tournament->end_date?->toDateString(),
                'status' => $tournament->status,
                'status_label' => $tournament->statusLabel(),
                'teams_count' => $tournament->teams_count,
                'matches_count' => $tournament->matches_count,
                'legs' => $tournament->legs,
            ]);

        return Inertia::render('tournaments/index', [
            'tournaments' => $tournaments,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('tournaments/create');
    }

    public function store(TournamentRequest $request): RedirectResponse
    {
        $tournament = Tournament::create([
            ...$request->validated(),
            'created_by' => $request->user()->id,
        ]);

        return redirect()
            ->route('tournaments.show', $tournament)
            ->with('success', 'Torneo creado correctamente.');
    }

    public function show(Tournament $tournament, StandingsCalculator $standings, TournamentStatistics $statistics): Response
    {
        $tournament->load(['teams' => fn ($query) => $query->withCount('players')]);

        return Inertia::render('tournaments/show', [
            'tournament' => [
                'id' => $tournament->id,
                'name' => $tournament->name,
                'slug' => $tournament->slug,
                'description' => $tournament->description,
                'location' => $tournament->location,
                'start_date' => $tournament->start_date?->toDateString(),
                'end_date' => $tournament->end_date?->toDateString(),
                'status' => $tournament->status,
                'status_label' => $tournament->statusLabel(),
                'legs' => $tournament->legs,
                'points_win' => $tournament->points_win,
                'points_draw' => $tournament->points_draw,
                'points_loss' => $tournament->points_loss,
                'has_fixture' => $tournament->hasFixture(),
            ],
            'teams' => $tournament->teams->map(fn ($team) => [
                'id' => $team->id,
                'name' => $team->name,
                'short_name' => $team->short_name,
                'coach' => $team->coach,
                'city' => $team->city,
                'color' => $team->color,
                'initials' => $team->initials(),
                'players_count' => $team->players_count,
            ]),
            'standings' => $standings->calculate($tournament),
            'summary' => $statistics->summary($tournament),
            'upcoming' => $tournament->matches()
                ->pending()
                ->with(['homeTeam:id,name,short_name', 'awayTeam:id,name,short_name'])
                ->orderBy('scheduled_at')
                ->limit(5)
                ->get()
                ->map(fn ($match) => [
                    'id' => $match->id,
                    'round' => $match->round,
                    'home' => $match->homeTeam->name,
                    'away' => $match->awayTeam->name,
                    'scheduled_at' => $match->scheduled_at?->format('d/m/Y H:i'),
                    'venue' => $match->venue,
                ]),
        ]);
    }

    public function edit(Tournament $tournament): Response
    {
        return Inertia::render('tournaments/edit', [
            'tournament' => [
                'id' => $tournament->id,
                'name' => $tournament->name,
                'description' => $tournament->description,
                'location' => $tournament->location,
                'start_date' => $tournament->start_date?->toDateString(),
                'end_date' => $tournament->end_date?->toDateString(),
                'legs' => $tournament->legs,
                'points_win' => $tournament->points_win,
                'points_draw' => $tournament->points_draw,
                'points_loss' => $tournament->points_loss,
                'status' => $tournament->status,
            ],
        ]);
    }

    public function update(TournamentRequest $request, Tournament $tournament): RedirectResponse
    {
        $tournament->update($request->validated());

        return redirect()
            ->route('tournaments.show', $tournament)
            ->with('success', 'Torneo actualizado correctamente.');
    }

    public function destroy(Tournament $tournament): RedirectResponse
    {
        // Las claves foráneas en cascada eliminan equipos, jugadores y partidos.
        $tournament->delete();

        return redirect()
            ->route('tournaments.index')
            ->with('success', 'Torneo eliminado junto con sus equipos y partidos.');
    }
}
