<?php

namespace App\Http\Controllers;

use App\Http\Requests\TeamRequest;
use App\Models\Team;
use App\Models\Tournament;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

/**
 * RF-03: registro de equipos dentro de un torneo.
 */
class TeamController extends Controller
{
    public function index(Tournament $tournament): Response
    {
        $tournament->load(['teams' => fn ($query) => $query->withCount('players')]);

        return Inertia::render('teams/index', [
            'tournament' => [
                'id' => $tournament->id,
                'name' => $tournament->name,
                'has_fixture' => $tournament->hasFixture(),
            ],
            'teams' => $tournament->teams->map(fn (Team $team) => [
                'id' => $team->id,
                'name' => $team->name,
                'short_name' => $team->short_name,
                'coach' => $team->coach,
                'city' => $team->city,
                'color' => $team->color,
                'initials' => $team->initials(),
                'players_count' => $team->players_count,
            ]),
        ]);
    }

    public function store(TeamRequest $request, Tournament $tournament): RedirectResponse
    {
        $tournament->teams()->create($request->validated());

        return back()->with('success', 'Equipo registrado correctamente.');
    }

    public function show(Tournament $tournament, Team $team): Response
    {
        abort_unless($team->tournament_id === $tournament->id, 404);

        $team->load('players');

        return Inertia::render('teams/show', [
            'tournament' => [
                'id' => $tournament->id,
                'name' => $tournament->name,
            ],
            'team' => [
                'id' => $team->id,
                'name' => $team->name,
                'short_name' => $team->short_name,
                'coach' => $team->coach,
                'city' => $team->city,
                'color' => $team->color,
                'initials' => $team->initials(),
            ],
            'players' => $team->players->map(fn ($player) => [
                'id' => $player->id,
                'first_name' => $player->first_name,
                'last_name' => $player->last_name,
                'full_name' => $player->full_name,
                'identification' => $player->identification,
                'jersey_number' => $player->jersey_number,
                'position' => $player->position,
                'birth_date' => $player->birth_date?->toDateString(),
                'is_captain' => $player->is_captain,
                'goals' => $player->events()->where('type', 'goal')->count(),
            ]),
        ]);
    }

    public function update(TeamRequest $request, Tournament $tournament, Team $team): RedirectResponse
    {
        abort_unless($team->tournament_id === $tournament->id, 404);

        $team->update($request->validated());

        return back()->with('success', 'Equipo actualizado correctamente.');
    }

    public function destroy(Tournament $tournament, Team $team): RedirectResponse
    {
        abort_unless($team->tournament_id === $tournament->id, 404);

        // Eliminar un equipo invalida el calendario: sus partidos caen en cascada.
        $team->delete();

        return back()->with('success', 'Equipo eliminado. Regenera el calendario si el torneo ya tenía partidos.');
    }
}
