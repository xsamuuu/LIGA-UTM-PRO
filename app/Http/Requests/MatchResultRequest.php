<?php

namespace App\Http\Requests;

use App\Models\Player;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MatchResultRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $match = $this->route('match');
        $squadIds = Player::whereIn('team_id', [$match->home_team_id, $match->away_team_id])->pluck('id');

        return [
            'home_score' => ['required', 'integer', 'min:0', 'max:50'],
            'away_score' => ['required', 'integer', 'min:0', 'max:50'],
            'status' => ['required', 'in:scheduled,played,cancelled'],
            'extra_time' => ['required', 'boolean'],
            'venue' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string', 'max:500'],
            'events' => ['array', 'max:60'],
            // Los eventos solo pueden referirse a jugadores de los dos equipos del partido.
            'events.*.player_id' => ['required', 'integer', Rule::in($squadIds)],
            'events.*.type' => ['required', 'in:goal,own_goal,assist,yellow_card,red_card'],
            'events.*.minute' => ['nullable', 'integer', 'min:1', 'max:130'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'home_score' => 'goles del local',
            'away_score' => 'goles del visitante',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'events.*.player_id.in' => 'El jugador seleccionado no pertenece a ninguno de los dos equipos del partido.',
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'home_score' => (int) $this->input('home_score', 0),
            'away_score' => (int) $this->input('away_score', 0),
            'extra_time' => $this->input('status') === 'played' && $this->boolean('extra_time'),
        ]);
    }

    /**
     * Coherencia entre el marcador y los goles individuales registrados:
     * no puede haber más goleadores que goles en el marcador.
     */
    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $match = $this->route('match');
            $events = collect($this->input('events', []));

            if ($events->isEmpty() || $validator->errors()->isNotEmpty()) {
                return;
            }

            $playersByTeam = Player::whereIn('team_id', [$match->home_team_id, $match->away_team_id])
                ->pluck('team_id', 'id');

            $goalsFor = [$match->home_team_id => 0, $match->away_team_id => 0];

            foreach ($events as $event) {
                $teamId = $playersByTeam[$event['player_id'] ?? null] ?? null;

                if ($teamId === null) {
                    continue;
                }

                if (($event['type'] ?? null) === 'goal') {
                    $goalsFor[$teamId]++;
                } elseif (($event['type'] ?? null) === 'own_goal') {
                    // El autogol se acredita al rival.
                    $rivalId = $teamId === $match->home_team_id ? $match->away_team_id : $match->home_team_id;
                    $goalsFor[$rivalId]++;
                }
            }

            if ($goalsFor[$match->home_team_id] > $this->integer('home_score')) {
                $validator->errors()->add('events', 'Registraste más goles del equipo local que los indicados en el marcador.');
            }

            if ($goalsFor[$match->away_team_id] > $this->integer('away_score')) {
                $validator->errors()->add('events', 'Registraste más goles del equipo visitante que los indicados en el marcador.');
            }
        });
    }
}
