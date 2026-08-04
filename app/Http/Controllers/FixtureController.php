<?php

namespace App\Http\Controllers;

use App\Models\Tournament;
use App\Services\FixtureGenerator;
use DomainException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/**
 * RF-04: generación automática de los enfrentamientos del torneo.
 */
class FixtureController extends Controller
{
    public function store(Request $request, Tournament $tournament, FixtureGenerator $generator): RedirectResponse
    {
        $hadFixture = $tournament->hasFixture();
        $data = $request->validate([
            'mode' => ['sometimes', 'in:automatic,manual'],
            'force' => ['sometimes', 'boolean'],
            'replace_existing' => ['sometimes', 'boolean'],
            'team_ids' => ['sometimes', 'array', 'min:2'],
            'team_ids.*' => ['required', 'integer', 'distinct'],
            'legs' => ['sometimes', 'integer', 'min:1', 'max:4'],
            'start_date' => ['sometimes', 'date'],
            'first_kickoff' => ['sometimes', 'date_format:H:i'],
            'days_between_rounds' => ['sometimes', 'integer', 'min:1', 'max:365'],
            'minutes_between_matches' => ['sometimes', 'integer', 'min:15', 'max:720'],
            'venue' => ['nullable', 'string', 'max:255'],
            'matches' => ['exclude_unless:mode,manual', 'required', 'array', 'min:1'],
            'matches.*.round' => ['required', 'integer', 'min:1', 'max:999'],
            'matches.*.home_team_id' => ['required', 'integer'],
            'matches.*.away_team_id' => ['required', 'integer', 'different:matches.*.home_team_id'],
            'matches.*.scheduled_at' => ['required', 'date'],
            'matches.*.venue' => ['nullable', 'string', 'max:255'],
        ], [
            'team_ids.min' => 'Selecciona al menos dos equipos.',
            'team_ids.required' => 'Selecciona los equipos que participarán.',
        ]);

        try {
            $created = ($data['mode'] ?? 'automatic') === 'manual'
                ? $generator->generateManual(
                    $tournament,
                    $data['matches'],
                    $request->boolean('force'),
                    ! $hadFixture || $request->boolean('replace_existing')
                )
                : $generator->generate($tournament, $request->boolean('force'), $data);
        } catch (DomainException $exception) {
            return back()->withErrors(['fixture' => $exception->getMessage()]);
        }

        return redirect()
            ->route('tournaments.matches.index', $tournament)
            ->with('success', ($data['mode'] ?? 'automatic') === 'manual' && $hadFixture
                ? "{$created} partidos agregados al calendario."
                : "Calendario generado: {$created} partidos programados.");
    }

    public function destroy(Tournament $tournament): RedirectResponse
    {
        $tournament->matches()->delete();
        $tournament->update(['status' => 'draft']);

        return back()->with('success', 'Calendario eliminado. Puedes generarlo de nuevo cuando quieras.');
    }
}
