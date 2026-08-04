<?php

namespace Tests\Feature;

use App\Models\Tournament;
use App\Models\User;
use App\Services\FixtureGenerator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

/**
 * RF-07: consulta de calendarios, resultados y estadísticas.
 * RF-08: generación de reportes del torneo.
 */
class PublicConsultationTest extends TestCase
{
    use RefreshDatabase;

    private Tournament $tournament;

    protected function setUp(): void
    {
        parent::setUp();

        $this->tournament = Tournament::create([
            'name' => 'Copa Pública',
            'description' => 'Torneo visible sin iniciar sesión.',
            'location' => 'Portoviejo',
            'start_date' => '2026-09-05',
            'legs' => 1,
            'points_win' => 3,
            'points_draw' => 1,
            'points_loss' => 0,
            'status' => 'in_progress',
        ]);

        foreach (['Alfa', 'Beta', 'Gamma', 'Delta'] as $name) {
            $team = $this->tournament->teams()->create(['name' => $name, 'short_name' => mb_substr($name, 0, 3)]);
            $team->players()->create([
                'first_name' => $name,
                'last_name' => 'Goleador',
                'jersey_number' => 9,
                'position' => 'delantero',
            ]);
        }

        app(FixtureGenerator::class)->generate($this->tournament->fresh());
        $this->tournament = $this->tournament->fresh();

        $match = $this->tournament->matches()->first();
        $match->update(['home_score' => 2, 'away_score' => 1, 'status' => 'played']);
        $match->events()->create([
            'player_id' => $match->homeTeam->players->first()->id,
            'team_id' => $match->home_team_id,
            'type' => 'goal',
            'minute' => 21,
        ]);
    }

    public function test_the_home_page_shows_published_tournaments_and_the_last_round()
    {
        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('welcome')
                ->has('tournaments', 1)
                ->where('spotlight.name', 'Copa Pública')
                ->has('spotlight.results', 1)
                ->has('spotlight.podium', 3));
    }

    public function test_draft_tournaments_stay_out_of_the_home_page()
    {
        Tournament::create([
            'name' => 'Torneo Borrador',
            'start_date' => '2026-10-01',
            'legs' => 1,
            'points_win' => 3,
            'points_draw' => 1,
            'points_loss' => 0,
            'status' => 'draft',
        ]);

        $this->get(route('home'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->has('tournaments', 1));
    }

    public function test_anyone_can_consult_a_tournament_without_signing_in()
    {
        $this->get(route('public.tournament', $this->tournament->slug))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('public/tournament')
                ->where('tournament.name', 'Copa Pública')
                ->has('standings', 4)
                ->has('rounds', 3)
                ->has('scorers', 1)
                ->where('summary.matches_played', 1)
                ->where('summary.matches_pending', 5));
    }

    public function test_the_calendar_standings_and_statistics_are_available_to_authenticated_users()
    {
        $spectator = User::factory()->create(['role' => 'spectator']);

        $this->actingAs($spectator)
            ->get(route('tournaments.matches.index', $this->tournament))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('matches/index')->has('rounds', 3));

        $this->actingAs($spectator)
            ->get(route('tournaments.standings', $this->tournament))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('standings/index')->has('standings', 4));

        $this->actingAs($spectator)
            ->get(route('tournaments.statistics', $this->tournament))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('statistics/index')
                ->has('scorers', 1)
                ->where('summary.goals', 3));
    }

    public function test_the_tournament_report_is_rendered_on_screen()
    {
        $spectator = User::factory()->create(['role' => 'spectator']);

        $this->actingAs($spectator)
            ->get(route('tournaments.report', $this->tournament))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('reports/index')
                ->has('standings', 4)
                ->has('results', 1));
    }

    public function test_the_report_downloads_as_a_pdf()
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $response = $this->actingAs($admin)->get(route('tournaments.report.pdf', $this->tournament));

        $response->assertOk()->assertHeader('content-type', 'application/pdf');

        $this->assertStringContainsString(
            "reporte-{$this->tournament->slug}.pdf",
            $response->headers->get('content-disposition')
        );
    }

    public function test_the_standings_are_exported_as_csv()
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $response = $this->actingAs($admin)->get(route('tournaments.report.csv', $this->tournament));

        $response->assertOk();

        $csv = $response->streamedContent();

        $this->assertStringContainsString('Pos;Equipo;PJ', $csv);
        $this->assertStringContainsString('Alfa', $csv);
    }

    public function test_the_dashboard_summarises_every_tournament()
    {
        $spectator = User::factory()->create(['role' => 'spectator']);

        $this->actingAs($spectator)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('dashboard')
                ->where('metrics.tournaments', 1)
                ->where('metrics.teams', 4)
                ->where('metrics.matches_played', 1)
                ->has('active_tournament.leaders', 4)
                ->has('recent_results', 1));
    }
}
