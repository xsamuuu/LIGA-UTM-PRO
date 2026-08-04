<?php

namespace Tests\Feature;

use App\Models\Player;
use App\Models\Team;
use App\Models\Tournament;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * RF-03: registro de equipos y jugadores.
 */
class TeamRosterTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Tournament $tournament;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create(['role' => 'admin']);
        $this->tournament = $this->makeTournament('Torneo Plantillas');
    }

    public function test_an_administrator_registers_a_team()
    {
        $this->actingAs($this->admin)
            ->post(route('tournaments.teams.store', $this->tournament), [
                'name' => 'Ciencias Informáticas',
                'short_name' => 'FCI',
                'coach' => 'Marlon Navia',
                'city' => 'Portoviejo',
                'color' => '#166534',
            ])
            ->assertRedirect();

        $this->assertSame(1, $this->tournament->teams()->count());
        $this->assertSame('FCI', Team::first()->initials());
    }

    public function test_team_names_cannot_repeat_inside_a_tournament()
    {
        $this->tournament->teams()->create(['name' => 'Ciencias Médicas']);

        $this->actingAs($this->admin)
            ->post(route('tournaments.teams.store', $this->tournament), ['name' => 'Ciencias Médicas'])
            ->assertSessionHasErrors('name');

        $this->assertSame(1, $this->tournament->teams()->count());
    }

    public function test_the_same_team_name_is_allowed_in_a_different_tournament()
    {
        $other = $this->makeTournament('Otro Torneo');
        $this->tournament->teams()->create(['name' => 'Ciencias Médicas']);

        $this->actingAs($this->admin)
            ->post(route('tournaments.teams.store', $other), ['name' => 'Ciencias Médicas'])
            ->assertSessionHasNoErrors();

        $this->assertSame(1, $other->teams()->count());
    }

    public function test_an_invalid_color_is_rejected()
    {
        $this->actingAs($this->admin)
            ->post(route('tournaments.teams.store', $this->tournament), ['name' => 'Equipo Color', 'color' => 'verde'])
            ->assertSessionHasErrors('color');
    }

    public function test_an_administrator_registers_a_player()
    {
        $team = $this->tournament->teams()->create(['name' => 'Ciencias Agrícolas']);

        $this->actingAs($this->admin)
            ->post(route('tournaments.players.store', [$this->tournament, $team]), [
                'first_name' => 'Bryan',
                'last_name' => 'Intriago',
                'jersey_number' => 10,
                'position' => 'delantero',
                'is_captain' => true,
            ])
            ->assertRedirect();

        $player = Player::first();

        $this->assertSame('Bryan Intriago', $player->full_name);
        $this->assertTrue($player->is_captain);
    }

    public function test_the_jersey_number_cannot_repeat_inside_a_team()
    {
        $team = $this->tournament->teams()->create(['name' => 'Ciencias Veterinarias']);
        $team->players()->create([
            'first_name' => 'Luis',
            'last_name' => 'Cevallos',
            'jersey_number' => 7,
            'position' => 'mediocampista',
        ]);

        $this->actingAs($this->admin)
            ->post(route('tournaments.players.store', [$this->tournament, $team]), [
                'first_name' => 'Otro',
                'last_name' => 'Jugador',
                'jersey_number' => 7,
                'position' => 'defensa',
            ])
            ->assertSessionHasErrors('jersey_number');

        $this->assertSame(1, $team->players()->count());
    }

    public function test_only_one_captain_remains_per_team()
    {
        $team = $this->tournament->teams()->create(['name' => 'Ciencias Administrativas']);
        $first = $team->players()->create([
            'first_name' => 'Primer',
            'last_name' => 'Capitán',
            'jersey_number' => 1,
            'position' => 'portero',
            'is_captain' => true,
        ]);

        $this->actingAs($this->admin)
            ->post(route('tournaments.players.store', [$this->tournament, $team]), [
                'first_name' => 'Nuevo',
                'last_name' => 'Capitán',
                'jersey_number' => 5,
                'position' => 'defensa',
                'is_captain' => true,
            ])
            ->assertRedirect();

        $this->assertFalse($first->refresh()->is_captain);
        $this->assertSame(1, $team->players()->where('is_captain', true)->count());
    }

    public function test_deleting_a_team_also_deletes_its_players()
    {
        $team = $this->tournament->teams()->create(['name' => 'Ingeniería Civil']);
        $team->players()->create([
            'first_name' => 'Pedro',
            'last_name' => 'Alcívar',
            'jersey_number' => 3,
            'position' => 'defensa',
        ]);

        $this->actingAs($this->admin)
            ->delete(route('tournaments.teams.destroy', [$this->tournament, $team]))
            ->assertRedirect();

        $this->assertSame(0, Team::count());
        $this->assertSame(0, Player::count());
    }

    public function test_a_spectator_cannot_register_teams()
    {
        $spectator = User::factory()->create(['role' => 'spectator']);

        $this->actingAs($spectator)
            ->post(route('tournaments.teams.store', $this->tournament), ['name' => 'Equipo Prohibido'])
            ->assertForbidden();

        $this->assertSame(0, Team::count());
    }

    public function test_a_team_from_another_tournament_returns_not_found()
    {
        $other = $this->makeTournament('Torneo Ajeno');
        $team = $other->teams()->create(['name' => 'Equipo Ajeno']);

        $this->actingAs($this->admin)
            ->get(route('tournaments.teams.show', [$this->tournament, $team]))
            ->assertNotFound();
    }

    private function makeTournament(string $name): Tournament
    {
        return Tournament::create([
            'name' => $name,
            'start_date' => '2026-09-01',
            'legs' => 1,
            'points_win' => 3,
            'points_draw' => 1,
            'points_loss' => 0,
            'status' => 'draft',
        ]);
    }
}
