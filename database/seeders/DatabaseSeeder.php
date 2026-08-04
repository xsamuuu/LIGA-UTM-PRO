<?php

namespace Database\Seeders;

use App\Models\MatchEvent;
use App\Models\Team;
use App\Models\Tournament;
use App\Models\User;
use App\Services\FixtureGenerator;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Datos de demostración: un torneo con equipos, plantillas completas,
     * calendario generado y las primeras jornadas ya jugadas.
     */
    public function run(): void
    {
        $admin = User::updateOrCreate(
            ['email' => 'admin@futbolpro.test'],
            [
                'name' => 'Administrador FutbolPro',
                'password' => Hash::make('password'),
                'role' => 'admin',
                'email_verified_at' => now(),
            ]
        );

        User::updateOrCreate(
            ['email' => 'espectador@futbolpro.test'],
            [
                'name' => 'Espectador',
                'password' => Hash::make('password'),
                'role' => 'spectator',
                'email_verified_at' => now(),
            ]
        );

        $tournament = Tournament::updateOrCreate(
            ['slug' => 'copa-utm-2026'],
            [
                'name' => 'Copa UTM 2026',
                'description' => 'Torneo interfacultades de la Universidad Técnica de Manabí, disputado en formato de liga a una vuelta.',
                'location' => 'Estadio Universitario, Portoviejo',
                'start_date' => '2026-08-08',
                'end_date' => '2026-10-17',
                'legs' => 1,
                'points_win' => 3,
                'points_draw' => 1,
                'points_loss' => 0,
                'status' => 'draft',
                'created_by' => $admin->id,
            ]
        );

        // Reiniciar el torneo demo para que el seeder sea idempotente.
        $tournament->teams()->delete();
        $tournament->matches()->delete();

        foreach ($this->squads() as $squad) {
            $team = $tournament->teams()->create([
                'name' => $squad['name'],
                'short_name' => $squad['short'],
                'coach' => $squad['coach'],
                'city' => 'Portoviejo',
                'color' => $squad['color'],
            ]);

            foreach ($squad['players'] as $index => [$first, $last, $position]) {
                $team->players()->create([
                    'first_name' => $first,
                    'last_name' => $last,
                    'jersey_number' => $index + 1,
                    'position' => $position,
                    'is_captain' => $index === 0,
                    'birth_date' => now()->subYears(20)->subDays($index * 37)->toDateString(),
                ]);
            }
        }

        app(FixtureGenerator::class)->generate($tournament->fresh(), force: true);

        $this->playFirstRounds($tournament->fresh(), rounds: 3);
    }

    /**
     * Registra resultados y goleadores de las primeras jornadas.
     */
    private function playFirstRounds(Tournament $tournament, int $rounds): void
    {
        // Secuencia fija de marcadores: los datos demo deben ser reproducibles.
        $scores = [[2, 1], [0, 0], [3, 2], [1, 0], [2, 2], [4, 1], [1, 3], [0, 2], [2, 0], [1, 1]];
        $index = 0;

        $matches = $tournament->matches()->where('round', '<=', $rounds)->with(['homeTeam.players', 'awayTeam.players'])->get();

        foreach ($matches as $match) {
            [$home, $away] = $scores[$index % count($scores)];
            $index++;

            $match->update([
                'home_score' => $home,
                'away_score' => $away,
                'status' => 'played',
            ]);

            $this->recordGoals($match, $match->homeTeam, $home);
            $this->recordGoals($match, $match->awayTeam, $away);

            // Una tarjeta amarilla por partido para alimentar el reporte disciplinario.
            $booked = $match->awayTeam->players->get($index % 11);

            if ($booked) {
                MatchEvent::create([
                    'match_id' => $match->id,
                    'player_id' => $booked->id,
                    'team_id' => $booked->team_id,
                    'type' => 'yellow_card',
                    'minute' => 20 + ($index % 60),
                ]);
            }
        }

        $tournament->update(['status' => 'in_progress']);
    }

    private function recordGoals($match, Team $team, int $goals): void
    {
        // Los goles se reparten entre delanteros y mediocampistas del equipo.
        $scorers = $team->players
            ->whereIn('position', ['delantero', 'mediocampista'])
            ->values();

        for ($i = 0; $i < $goals; $i++) {
            $player = $scorers->get(($match->id + $i) % max(1, $scorers->count()));

            if (! $player) {
                continue;
            }

            MatchEvent::create([
                'match_id' => $match->id,
                'player_id' => $player->id,
                'team_id' => $team->id,
                'type' => 'goal',
                'minute' => 10 + (($match->id + $i * 17) % 80),
            ]);
        }
    }

    /**
     * Seis equipos con plantilla de once jugadores cada uno.
     *
     * @return array<int, array<string, mixed>>
     */
    private function squads(): array
    {
        $formation = ['portero', 'defensa', 'defensa', 'defensa', 'defensa', 'mediocampista', 'mediocampista', 'mediocampista', 'delantero', 'delantero', 'delantero'];

        $rosters = [
            'Ciencias Informáticas' => ['Luis Cevallos', 'Andrés Bravo', 'Mateo Zambrano', 'Iván Loor', 'Carlos Vera', 'Jorge Macías', 'Diego Pico', 'Kevin Salazar', 'Bryan Intriago', 'Josué Moreira', 'Erick Chávez'],
            'Ingeniería Civil' => ['Pedro Alcívar', 'Tomás Mero', 'Julio Parrales', 'Fabián Rivas', 'Marco Solórzano', 'Álex Cañarte', 'Danilo Ponce', 'Renato Gómez', 'Steven Delgado', 'Ariel Cedeño', 'Gabriel Tuárez'],
            'Ciencias Médicas' => ['Hugo Villamar', 'Samuel Ávila', 'Ronny Plúa', 'Néstor Baque', 'Wilson Toala', 'Ariel Ramos', 'Lenin Arteaga', 'Cristian Peña', 'Emilio Ortega', 'Damián Suárez', 'Adrián Yépez'],
            'Ciencias Administrativas' => ['Óscar Briones', 'Ramiro Castro', 'Elías Guerrero', 'Alan Espinales', 'Iker Muñoz', 'Sergio Palma', 'Milton Reyes', 'Franco Rosado', 'Ivo Sánchez', 'Nahuel Torres', 'Pablo Ulloa'],
            'Ciencias Veterinarias' => ['Braulio Vinces', 'Manuel Andrade', 'Rubén Bailón', 'Isaac Coello', 'Ángel Demera', 'Fausto Estrada', 'Gonzalo Farías', 'Héctor Guillén', 'Iván Hidalgo', 'Joel Jaramillo', 'Kléber Lucas'],
            'Ciencias Agrícolas' => ['César Merchán', 'Dennis Nieto', 'Efrén Ochoa', 'Fidel Pazmiño', 'Genaro Quiroz', 'Homero Rendón', 'Iván Saltos', 'Jimmy Tomalá', 'Kurt Urbina', 'Lucas Valencia', 'Mario Zapata'],
        ];

        $shorts = ['FCI', 'CIV', 'MED', 'ADM', 'VET', 'AGR'];
        $colors = ['#166534', '#1D4ED8', '#B91C1C', '#B45309', '#6D28D9', '#0F766E'];
        $coaches = ['Marlon Navia', 'Juan Benítez', 'Ricardo Malla', 'Benjamín López', 'Óscar López', 'Ana Méndez'];

        $squads = [];
        $i = 0;

        foreach ($rosters as $name => $players) {
            $squads[] = [
                'name' => $name,
                'short' => $shorts[$i],
                'color' => $colors[$i],
                'coach' => $coaches[$i],
                'players' => collect($players)->map(function (string $fullName, int $index) use ($formation) {
                    [$first, $last] = explode(' ', $fullName, 2);

                    return [$first, $last, $formation[$index]];
                })->all(),
            ];
            $i++;
        }

        return $squads;
    }
}
