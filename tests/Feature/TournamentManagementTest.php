<?php

namespace Tests\Feature;

use App\Models\Tournament;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * RF-02: creación, modificación y eliminación de torneos, restringida al
 * administrador.
 */
class TournamentManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_administrator_creates_a_tournament()
    {
        $this->actingAs($this->admin())
            ->post(route('tournaments.store'), $this->payload())
            ->assertRedirect();

        $tournament = Tournament::firstWhere('name', 'Copa de Prueba');

        $this->assertNotNull($tournament);
        $this->assertSame('copa-de-prueba', $tournament->slug);
        $this->assertSame(3, $tournament->points_win);
    }

    public function test_a_spectator_cannot_create_tournaments()
    {
        $this->actingAs($this->spectator())
            ->post(route('tournaments.store'), $this->payload())
            ->assertForbidden();

        $this->assertSame(0, Tournament::count());
    }

    public function test_guests_are_redirected_to_the_login_page()
    {
        $this->get(route('tournaments.index'))->assertRedirect(route('login'));
    }

    public function test_an_administrator_updates_a_tournament()
    {
        $tournament = Tournament::create($this->payload());

        $this->actingAs($this->admin())
            ->put(route('tournaments.update', $tournament), $this->payload([
                'name' => 'Copa Renombrada',
                'status' => 'in_progress',
            ]))
            ->assertRedirect();

        $tournament->refresh();

        $this->assertSame('Copa Renombrada', $tournament->name);
        $this->assertSame('copa-renombrada', $tournament->slug);
        $this->assertSame('in_progress', $tournament->status);
    }

    public function test_an_administrator_deletes_a_tournament()
    {
        $tournament = Tournament::create($this->payload());

        $this->actingAs($this->admin())
            ->delete(route('tournaments.destroy', $tournament))
            ->assertRedirect(route('tournaments.index'));

        $this->assertSame(0, Tournament::count());
    }

    public function test_the_scoring_system_must_be_consistent()
    {
        $this->actingAs($this->admin())
            ->post(route('tournaments.store'), $this->payload(['points_win' => 1, 'points_draw' => 3]))
            ->assertSessionHasErrors('points_win');

        $this->assertSame(0, Tournament::count());
    }

    public function test_the_tournament_name_is_required()
    {
        $this->actingAs($this->admin())
            ->post(route('tournaments.store'), $this->payload(['name' => '']))
            ->assertSessionHasErrors('name');
    }

    public function test_the_slug_stays_unique_between_tournaments_with_the_same_name()
    {
        $this->actingAs($this->admin())->post(route('tournaments.store'), $this->payload());
        $this->actingAs($this->admin())->post(route('tournaments.store'), $this->payload());

        $this->assertSame(['copa-de-prueba', 'copa-de-prueba-2'], Tournament::orderBy('id')->pluck('slug')->all());
    }

    private function admin(): User
    {
        return User::factory()->create(['role' => 'admin']);
    }

    private function spectator(): User
    {
        return User::factory()->create(['role' => 'spectator']);
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Copa de Prueba',
            'description' => 'Torneo de prueba automatizada.',
            'location' => 'Portoviejo',
            'start_date' => '2026-09-01',
            'end_date' => '2026-11-01',
            'legs' => 1,
            'points_win' => 3,
            'points_draw' => 1,
            'points_loss' => 0,
            'status' => 'draft',
        ], $overrides);
    }
}
