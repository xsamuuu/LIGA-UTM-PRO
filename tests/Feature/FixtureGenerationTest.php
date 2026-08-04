<?php

namespace Tests\Feature;

use App\Models\GameMatch;
use App\Models\Tournament;
use App\Models\User;
use App\Services\FixtureGenerator;
use App\Services\StandingsCalculator;
use DomainException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * RF-04: generación automática de los enfrentamientos del torneo.
 */
class FixtureGenerationTest extends TestCase
{
    use RefreshDatabase;

    public function test_with_an_even_number_of_teams_everyone_plays_everyone_once()
    {
        $tournament = $this->makeTournament(6);

        $created = app(FixtureGenerator::class)->generate($tournament);

        // 6 equipos: 5 jornadas de 3 partidos = 15 enfrentamientos.
        $this->assertSame(15, $created);
        $this->assertSame(5, (int) $tournament->matches()->max('round'));

        foreach ($tournament->teams as $team) {
            $this->assertSame(5, $this->matchesPlayedBy($tournament, $team->id));
        }
    }

    public function test_with_an_odd_number_of_teams_one_rests_each_round()
    {
        $tournament = $this->makeTournament(5);

        $created = app(FixtureGenerator::class)->generate($tournament);

        // 5 equipos: 5 jornadas de 2 partidos = 10 enfrentamientos.
        $this->assertSame(10, $created);
        $this->assertSame(5, (int) $tournament->matches()->max('round'));

        foreach ($tournament->teams as $team) {
            $this->assertSame(4, $this->matchesPlayedBy($tournament, $team->id));
        }
    }

    public function test_no_team_faces_itself_and_no_pairing_repeats()
    {
        $tournament = $this->makeTournament(7);

        app(FixtureGenerator::class)->generate($tournament);

        $pairs = [];

        foreach ($tournament->matches as $match) {
            $this->assertNotSame($match->home_team_id, $match->away_team_id);

            $pair = [$match->home_team_id, $match->away_team_id];
            sort($pair);
            $pairs[] = implode('-', $pair);
        }

        $this->assertCount(count(array_unique($pairs)), $pairs);
    }

    public function test_every_round_holds_at_most_one_match_per_team()
    {
        $tournament = $this->makeTournament(6);

        app(FixtureGenerator::class)->generate($tournament);

        foreach ($tournament->matches->groupBy('round') as $round => $matches) {
            $teamIds = $matches->flatMap(fn ($match) => [$match->home_team_id, $match->away_team_id]);

            $this->assertSame(
                $teamIds->count(),
                $teamIds->unique()->count(),
                "Un equipo aparece dos veces en la jornada {$round}."
            );
        }
    }

    public function test_two_legs_double_the_rounds_and_swap_home_advantage()
    {
        $tournament = $this->makeTournament(4, legs: 2);

        $created = app(FixtureGenerator::class)->generate($tournament);

        // 4 equipos, dos vueltas: 6 jornadas de 2 partidos = 12 enfrentamientos.
        $this->assertSame(12, $created);
        $this->assertSame(6, (int) $tournament->matches()->max('round'));

        $first = $tournament->matches()->where('round', 1)->orderBy('id')->first();

        $this->assertTrue(
            $tournament->matches()
                ->where('home_team_id', $first->away_team_id)
                ->where('away_team_id', $first->home_team_id)
                ->exists()
        );
    }

    public function test_rounds_are_scheduled_one_week_apart()
    {
        $tournament = $this->makeTournament(4);

        app(FixtureGenerator::class)->generate($tournament);

        $firstRound = $tournament->matches()->where('round', 1)->orderBy('scheduled_at')->first();
        $secondRound = $tournament->matches()->where('round', 2)->orderBy('scheduled_at')->first();

        $this->assertSame(7, (int) $firstRound->scheduled_at->diffInDays($secondRound->scheduled_at));
    }

    public function test_custom_schedule_can_exclude_teams_and_choose_times_and_legs()
    {
        $tournament = $this->makeTournament(5);
        $included = $tournament->teams()->take(4)->pluck('id')->all();
        $excluded = $tournament->teams()->whereNotIn('id', $included)->first();

        $created = app(FixtureGenerator::class)->generate($tournament, options: [
            'team_ids' => $included,
            'legs' => 2,
            'start_date' => '2026-10-01',
            'first_kickoff' => '18:30',
            'days_between_rounds' => 3,
            'minutes_between_matches' => 90,
            'venue' => 'Cancha central',
        ]);

        $this->assertSame(12, $created);
        $this->assertSame(0, $this->matchesPlayedBy($tournament, $excluded->id));

        $firstRound = $tournament->matches()->where('round', 1)->orderBy('scheduled_at')->get();
        $this->assertSame('2026-10-01 18:30', $firstRound[0]->scheduled_at->format('Y-m-d H:i'));
        $this->assertSame('2026-10-01 20:00', $firstRound[1]->scheduled_at->format('Y-m-d H:i'));
        $this->assertSame('Cancha central', $firstRound[0]->venue);

        $secondRound = $tournament->matches()->where('round', 2)->orderBy('scheduled_at')->first();
        $this->assertSame('2026-10-04 18:30', $secondRound->scheduled_at->format('Y-m-d H:i'));
    }

    public function test_an_admin_can_create_a_manual_schedule_and_its_standings_table()
    {
        $tournament = $this->makeTournament(4);
        $admin = User::factory()->create(['role' => 'admin']);
        $teams = $tournament->teams()->pluck('id')->values();

        $this->actingAs($admin)->post(route('tournaments.fixture.store', $tournament), [
            'mode' => 'manual',
            'force' => false,
            'matches' => [
                [
                    'round' => 1,
                    'home_team_id' => $teams[0],
                    'away_team_id' => $teams[1],
                    'scheduled_at' => '2026-10-10 18:00',
                    'venue' => 'Cancha A',
                ],
                [
                    'round' => 2,
                    'home_team_id' => $teams[1],
                    'away_team_id' => $teams[2],
                    'scheduled_at' => '2026-10-12 20:00',
                    'venue' => 'Cancha B',
                ],
            ],
        ])->assertRedirect(route('tournaments.matches.index', $tournament));

        $this->assertSame(2, $tournament->matches()->count());
        $this->assertDatabaseHas('matches', [
            'tournament_id' => $tournament->id,
            'home_team_id' => $teams[0],
            'away_team_id' => $teams[1],
            'venue' => 'Cancha A',
        ]);

        $table = app(StandingsCalculator::class)->calculate($tournament->fresh());
        $this->assertCount(3, $table);
        $this->assertEqualsCanonicalizing($teams->take(3)->all(), collect($table)->pluck('team_id')->all());
    }

    public function test_a_manual_match_is_appended_without_deleting_the_existing_calendar()
    {
        $tournament = $this->makeTournament(4);
        app(FixtureGenerator::class)->generate($tournament);
        $admin = User::factory()->create(['role' => 'admin']);
        $originalCount = $tournament->matches()->count();
        $played = $tournament->matches()->first();
        $played->update(['home_score' => 1, 'away_score' => 0, 'status' => 'played']);
        $teams = $tournament->teams()->pluck('id')->values();

        $this->actingAs($admin)->post(route('tournaments.fixture.store', $tournament), [
            'mode' => 'manual',
            'matches' => [[
                'round' => 10,
                'home_team_id' => $teams[0],
                'away_team_id' => $teams[1],
                'scheduled_at' => '2026-11-01 19:00',
                'venue' => 'Cancha extra',
            ]],
        ])->assertRedirect(route('tournaments.matches.index', $tournament));

        $this->assertSame($originalCount + 1, $tournament->matches()->count());
        $this->assertDatabaseHas('matches', [
            'id' => $played->id,
            'status' => 'played',
            'home_score' => 1,
        ]);
        $this->assertDatabaseHas('matches', [
            'tournament_id' => $tournament->id,
            'round' => 10,
            'venue' => 'Cancha extra',
        ]);
    }

    public function test_at_least_two_teams_are_required()
    {
        $tournament = $this->makeTournament(1);

        $this->expectException(DomainException::class);

        app(FixtureGenerator::class)->generate($tournament);
    }

    public function test_regenerating_over_existing_results_requires_confirmation()
    {
        $tournament = $this->makeTournament(4);
        app(FixtureGenerator::class)->generate($tournament);

        $tournament->matches()->first()->update(['home_score' => 1, 'away_score' => 0, 'status' => 'played']);

        try {
            app(FixtureGenerator::class)->generate($tournament->fresh());
            $this->fail('Se esperaba una excepción al regenerar sobre resultados existentes.');
        } catch (DomainException $exception) {
            $this->assertStringContainsString('resultados', $exception->getMessage());
        }

        // Con la confirmación explícita sí se reemplaza el calendario.
        $created = app(FixtureGenerator::class)->generate($tournament->fresh(), force: true);

        $this->assertSame(6, $created);
        $this->assertSame(0, $tournament->matches()->played()->count());
    }

    public function test_generating_the_fixture_from_the_route_marks_the_tournament_as_scheduled()
    {
        $tournament = $this->makeTournament(4);
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->post(route('tournaments.fixture.store', $tournament))
            ->assertRedirect(route('tournaments.matches.index', $tournament));

        $this->assertSame('scheduled', $tournament->refresh()->status);
        $this->assertSame(6, $tournament->matches()->count());
    }

    public function test_the_automatic_form_payload_generates_the_fixture()
    {
        $tournament = $this->makeTournament(4);
        $admin = User::factory()->create(['role' => 'admin']);

        $response = $this->actingAs($admin)->post(route('tournaments.fixture.store', $tournament), [
            'mode' => 'automatic',
            'force' => false,
            'replace_existing' => false,
            'team_ids' => $tournament->teams()->pluck('id')->all(),
            'legs' => 1,
            'start_date' => '2026-09-05',
            'first_kickoff' => '15:00',
            'days_between_rounds' => 7,
            'minutes_between_matches' => 120,
            'venue' => '',
            'matches' => [],
        ]);

        $response->assertSessionHasNoErrors()
            ->assertRedirect(route('tournaments.matches.index', $tournament));
        $this->assertSame(6, $tournament->matches()->count());
    }

    public function test_generating_without_enough_teams_reports_an_error()
    {
        $tournament = $this->makeTournament(1);
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->post(route('tournaments.fixture.store', $tournament))
            ->assertSessionHasErrors('fixture');

        $this->assertSame(0, $tournament->matches()->count());
    }

    public function test_a_spectator_cannot_generate_the_fixture()
    {
        $tournament = $this->makeTournament(4);
        $spectator = User::factory()->create(['role' => 'spectator']);

        $this->actingAs($spectator)
            ->post(route('tournaments.fixture.store', $tournament))
            ->assertForbidden();

        $this->assertSame(0, $tournament->matches()->count());
    }

    public function test_deleting_the_fixture_returns_the_tournament_to_draft()
    {
        $tournament = $this->makeTournament(4);
        app(FixtureGenerator::class)->generate($tournament);
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->delete(route('tournaments.fixture.destroy', $tournament))
            ->assertRedirect();

        $this->assertSame(0, $tournament->matches()->count());
        $this->assertSame('draft', $tournament->refresh()->status);
    }

    public function test_an_admin_can_delete_one_match_without_deleting_the_rest()
    {
        $tournament = $this->makeTournament(4);
        app(FixtureGenerator::class)->generate($tournament);
        $admin = User::factory()->create(['role' => 'admin']);
        $match = $tournament->matches()->first();

        $this->actingAs($admin)
            ->delete(route('tournaments.matches.destroy', [$tournament, $match]))
            ->assertRedirect();

        $this->assertDatabaseMissing('matches', ['id' => $match->id]);
        $this->assertSame(5, $tournament->matches()->count());
        $this->assertSame('scheduled', $tournament->refresh()->status);
    }

    private function matchesPlayedBy(Tournament $tournament, int $teamId): int
    {
        return GameMatch::where('tournament_id', $tournament->id)
            ->where(fn ($query) => $query->where('home_team_id', $teamId)->orWhere('away_team_id', $teamId))
            ->count();
    }

    private function makeTournament(int $teams, int $legs = 1): Tournament
    {
        $tournament = Tournament::create([
            'name' => "Torneo de {$teams} equipos",
            'start_date' => '2026-09-05',
            'legs' => $legs,
            'points_win' => 3,
            'points_draw' => 1,
            'points_loss' => 0,
            'status' => 'draft',
        ]);

        foreach (range(1, $teams) as $index) {
            $tournament->teams()->create(['name' => "Equipo {$index}"]);
        }

        return $tournament->fresh();
    }
}
