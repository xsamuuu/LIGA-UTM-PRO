<?php

namespace Tests\Feature;

use App\Models\GameMatch;
use App\Models\MatchEvent;
use App\Models\Team;
use App\Models\Tournament;
use App\Models\User;
use App\Services\FixtureGenerator;
use App\Services\StandingsCalculator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * RF-05: registro de resultados de los partidos.
 * RF-06: cálculo automático de la tabla de posiciones.
 */
class MatchResultTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Tournament $tournament;

    private GameMatch $match;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create(['role' => 'admin']);

        $this->tournament = Tournament::create([
            'name' => 'Torneo Resultados',
            'start_date' => '2026-09-05',
            'legs' => 1,
            'points_win' => 3,
            'points_draw' => 1,
            'points_loss' => 0,
            'status' => 'draft',
        ]);

        foreach (['Alfa', 'Beta', 'Gamma', 'Delta'] as $name) {
            $team = $this->tournament->teams()->create(['name' => $name]);

            foreach (range(1, 3) as $number) {
                $team->players()->create([
                    'first_name' => $name,
                    'last_name' => "Jugador {$number}",
                    'jersey_number' => $number,
                    'position' => 'delantero',
                ]);
            }
        }

        app(FixtureGenerator::class)->generate($this->tournament->fresh());

        $this->tournament = $this->tournament->fresh();
        $this->match = $this->tournament->matches()->first();
    }

    public function test_an_administrator_records_a_result()
    {
        $this->actingAs($this->admin)
            ->put(route('tournaments.matches.update', [$this->tournament, $this->match]), [
                'home_score' => 3,
                'away_score' => 1,
                'status' => 'played',
            ])
            ->assertRedirect(route('tournaments.matches.index', $this->tournament));

        $this->match->refresh();

        $this->assertSame(3, $this->match->home_score);
        $this->assertTrue($this->match->isPlayed());
        $this->assertSame('3 - 1', $this->match->scoreline());
        $this->assertSame($this->match->home_team_id, $this->match->winnerTeamId());
        // El primer resultado pone el torneo en curso.
        $this->assertSame('in_progress', $this->tournament->refresh()->status);
    }

    public function test_a_draw_has_no_winner()
    {
        $this->actingAs($this->admin)->put(route('tournaments.matches.update', [$this->tournament, $this->match]), [
            'home_score' => 2,
            'away_score' => 2,
            'status' => 'played',
        ]);

        $this->assertNull($this->match->refresh()->winnerTeamId());
    }

    public function test_an_administrator_can_mark_that_a_match_had_extra_time()
    {
        $this->actingAs($this->admin)->put(route('tournaments.matches.update', [$this->tournament, $this->match]), [
            'home_score' => 2,
            'away_score' => 1,
            'status' => 'played',
            'extra_time' => true,
        ])->assertRedirect(route('tournaments.matches.index', $this->tournament));

        $this->assertTrue($this->match->refresh()->extra_time);
    }

    public function test_a_spectator_cannot_record_results()
    {
        $spectator = User::factory()->create(['role' => 'spectator']);

        $this->actingAs($spectator)
            ->put(route('tournaments.matches.update', [$this->tournament, $this->match]), [
                'home_score' => 1,
                'away_score' => 0,
                'status' => 'played',
            ])
            ->assertForbidden();

        $this->assertFalse($this->match->refresh()->isPlayed());
    }

    public function test_negative_scores_are_rejected()
    {
        $this->actingAs($this->admin)
            ->put(route('tournaments.matches.update', [$this->tournament, $this->match]), [
                'home_score' => -1,
                'away_score' => 0,
                'status' => 'played',
            ])
            ->assertSessionHasErrors('home_score');
    }

    public function test_scorers_are_stored_with_the_result()
    {
        $scorer = $this->match->homeTeam->players->first();

        $this->actingAs($this->admin)
            ->put(route('tournaments.matches.update', [$this->tournament, $this->match]), [
                'home_score' => 2,
                'away_score' => 0,
                'status' => 'played',
                'events' => [
                    ['player_id' => $scorer->id, 'type' => 'goal', 'minute' => 15],
                    ['player_id' => $scorer->id, 'type' => 'goal', 'minute' => 63],
                ],
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame(2, MatchEvent::where('type', 'goal')->count());
        $this->assertSame($scorer->team_id, MatchEvent::first()->team_id);
    }

    public function test_more_scorers_than_goals_is_rejected()
    {
        $scorer = $this->match->homeTeam->players->first();

        $this->actingAs($this->admin)
            ->put(route('tournaments.matches.update', [$this->tournament, $this->match]), [
                'home_score' => 1,
                'away_score' => 0,
                'status' => 'played',
                'events' => [
                    ['player_id' => $scorer->id, 'type' => 'goal', 'minute' => 15],
                    ['player_id' => $scorer->id, 'type' => 'goal', 'minute' => 63],
                ],
            ])
            ->assertSessionHasErrors('events');

        $this->assertSame(0, MatchEvent::count());
    }

    public function test_an_own_goal_counts_for_the_rival()
    {
        $player = $this->match->homeTeam->players->first();

        // El autogol del local suma al visitante: 0-1 es coherente.
        $this->actingAs($this->admin)
            ->put(route('tournaments.matches.update', [$this->tournament, $this->match]), [
                'home_score' => 0,
                'away_score' => 1,
                'status' => 'played',
                'events' => [['player_id' => $player->id, 'type' => 'own_goal', 'minute' => 30]],
            ])
            ->assertSessionHasNoErrors();

        $this->assertSame(1, MatchEvent::where('type', 'own_goal')->count());
    }

    public function test_a_player_outside_the_match_is_rejected()
    {
        $foreignPlayer = $this->tournament->teams()
            ->whereNotIn('id', [$this->match->home_team_id, $this->match->away_team_id])
            ->first()
            ->players()
            ->first();

        $this->actingAs($this->admin)
            ->put(route('tournaments.matches.update', [$this->tournament, $this->match]), [
                'home_score' => 1,
                'away_score' => 0,
                'status' => 'played',
                'events' => [['player_id' => $foreignPlayer->id, 'type' => 'goal', 'minute' => 10]],
            ])
            ->assertSessionHasErrors('events.0.player_id');
    }

    public function test_correcting_a_result_replaces_previous_events()
    {
        $scorer = $this->match->homeTeam->players->first();

        $this->actingAs($this->admin)->put(route('tournaments.matches.update', [$this->tournament, $this->match]), [
            'home_score' => 1,
            'away_score' => 0,
            'status' => 'played',
            'events' => [['player_id' => $scorer->id, 'type' => 'goal', 'minute' => 10]],
        ]);

        $this->actingAs($this->admin)->put(route('tournaments.matches.update', [$this->tournament, $this->match]), [
            'home_score' => 0,
            'away_score' => 0,
            'status' => 'played',
            'events' => [],
        ]);

        $this->assertSame(0, MatchEvent::count());
        $this->assertSame(0, $this->match->refresh()->home_score);
    }

    public function test_a_match_from_another_tournament_returns_not_found()
    {
        $other = Tournament::create([
            'name' => 'Torneo Ajeno',
            'start_date' => '2026-09-05',
            'legs' => 1,
            'points_win' => 3,
            'points_draw' => 1,
            'points_loss' => 0,
            'status' => 'draft',
        ]);

        $this->actingAs($this->admin)
            ->get(route('tournaments.matches.edit', [$other, $this->match]))
            ->assertNotFound();
    }

    public function test_the_standings_are_calculated_from_recorded_results()
    {
        $teams = $this->tournament->teams->keyBy('name');

        // Alfa gana 2-0 a Beta y una semana después empata 1-1 con Gamma:
        // las fechas fijan el orden con el que se arma la racha.
        $this->playMatch($teams['Alfa'], $teams['Beta'], 2, 0, '2026-09-05 15:00');
        $this->playMatch($teams['Alfa'], $teams['Gamma'], 1, 1, '2026-09-12 15:00');

        $table = collect(app(StandingsCalculator::class)->calculate($this->tournament->fresh()))->keyBy('team');

        $this->assertSame(4, $table['Alfa']['points']);
        $this->assertSame(2, $table['Alfa']['played']);
        $this->assertSame(1, $table['Alfa']['won']);
        $this->assertSame(1, $table['Alfa']['drawn']);
        $this->assertSame(0, $table['Alfa']['lost']);
        $this->assertSame(3, $table['Alfa']['goals_for']);
        $this->assertSame(1, $table['Alfa']['goals_against']);
        $this->assertSame(2, $table['Alfa']['goal_difference']);
        $this->assertSame(1, $table['Alfa']['position']);
        $this->assertSame(['G', 'E'], $table['Alfa']['form']);

        $this->assertSame(0, $table['Beta']['points']);
        $this->assertSame(1, $table['Beta']['lost']);
        $this->assertSame(1, $table['Gamma']['points']);
        $this->assertSame(0, $table['Delta']['played']);
    }

    public function test_the_standings_honour_a_custom_scoring_system()
    {
        $this->tournament->update(['points_win' => 2, 'points_draw' => 1]);
        $teams = $this->tournament->teams->keyBy('name');

        $this->playMatch($teams['Alfa'], $teams['Beta'], 1, 0);

        $table = collect(app(StandingsCalculator::class)->calculate($this->tournament->fresh()))->keyBy('team');

        $this->assertSame(2, $table['Alfa']['points']);
    }

    public function test_goal_difference_breaks_a_tie_on_points()
    {
        $teams = $this->tournament->teams->keyBy('name');

        // Ambos ganan un partido, pero Beta lo hace por mayor diferencia.
        $this->playMatch($teams['Alfa'], $teams['Delta'], 1, 0);
        $this->playMatch($teams['Beta'], $teams['Gamma'], 4, 0);

        $table = app(StandingsCalculator::class)->calculate($this->tournament->fresh());

        $this->assertSame('Beta', $table[0]['team']);
        $this->assertSame('Alfa', $table[1]['team']);
    }

    public function test_pending_matches_do_not_affect_the_standings()
    {
        $table = app(StandingsCalculator::class)->calculate($this->tournament);

        $this->assertCount(4, $table);
        $this->assertSame(0, collect($table)->sum('played'));
        $this->assertSame(0, collect($table)->sum('points'));
    }

    public function test_the_tournament_is_marked_finished_when_no_matches_remain()
    {
        foreach ($this->tournament->matches as $match) {
            $this->actingAs($this->admin)->put(route('tournaments.matches.update', [$this->tournament, $match]), [
                'home_score' => 1,
                'away_score' => 1,
                'status' => 'played',
            ]);
        }

        $this->assertSame('finished', $this->tournament->refresh()->status);
    }

    /**
     * Marca como jugado el partido del calendario entre los dos equipos dados.
     * La fecha permite fijar el orden cronológico cuando la prueba lo necesita.
     */
    private function playMatch(Team $home, Team $away, int $homeScore, int $awayScore, ?string $playedOn = null): void
    {
        $match = $this->tournament->matches()
            ->where(function ($query) use ($home, $away) {
                $query->where('home_team_id', $home->id)->where('away_team_id', $away->id);
            })
            ->orWhere(function ($query) use ($home, $away) {
                $query->where('home_team_id', $away->id)->where('away_team_id', $home->id);
            })
            ->firstOrFail();

        // El calendario decide quién es local: se invierte el marcador si hace falta.
        $isHome = $match->home_team_id === $home->id;

        $match->update(array_filter([
            'home_score' => $isHome ? $homeScore : $awayScore,
            'away_score' => $isHome ? $awayScore : $homeScore,
            'status' => 'played',
            'scheduled_at' => $playedOn,
        ], fn ($value) => $value !== null));
    }
}
