<?php

namespace App\Http\Controllers;

use App\Http\Requests\PlayerRequest;
use App\Models\Player;
use App\Models\Team;
use App\Models\Tournament;
use Illuminate\Http\RedirectResponse;

/**
 * RF-03: registro de jugadores por equipo.
 */
class PlayerController extends Controller
{
    public function store(PlayerRequest $request, Tournament $tournament, Team $team): RedirectResponse
    {
        abort_unless($team->tournament_id === $tournament->id, 404);

        $player = $team->players()->create($request->validated());

        // Solo puede haber un capitán por equipo.
        if ($player->is_captain) {
            $this->clearOtherCaptains($team, $player->id);
        }

        return back()->with('success', 'Jugador registrado correctamente.');
    }

    public function update(PlayerRequest $request, Tournament $tournament, Team $team, Player $player): RedirectResponse
    {
        abort_unless($team->tournament_id === $tournament->id && $player->team_id === $team->id, 404);

        $player->update($request->validated());

        if ($player->is_captain) {
            $this->clearOtherCaptains($team, $player->id);
        }

        return back()->with('success', 'Jugador actualizado correctamente.');
    }

    public function destroy(Tournament $tournament, Team $team, Player $player): RedirectResponse
    {
        abort_unless($team->tournament_id === $tournament->id && $player->team_id === $team->id, 404);

        $player->delete();

        return back()->with('success', 'Jugador eliminado.');
    }

    private function clearOtherCaptains(Team $team, int $captainId): void
    {
        $team->players()->whereKeyNot($captainId)->where('is_captain', true)->update(['is_captain' => false]);
    }
}
