<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PlayerRequest extends FormRequest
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
        $teamId = $this->route('team')->id;
        $playerId = $this->route('player')?->id;

        return [
            'first_name' => ['required', 'string', 'min:2', 'max:60'],
            'last_name' => ['required', 'string', 'min:2', 'max:60'],
            'identification' => ['nullable', 'string', 'max:20'],
            'jersey_number' => [
                'required', 'integer', 'min:1', 'max:99',
                // Un dorsal no puede repetirse dentro del equipo.
                Rule::unique('players', 'jersey_number')
                    ->where(fn ($query) => $query->where('team_id', $teamId))
                    ->ignore($playerId),
            ],
            'position' => ['required', 'in:portero,defensa,mediocampista,delantero'],
            'birth_date' => ['nullable', 'date', 'before:today'],
            'is_captain' => ['boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'first_name' => 'nombres',
            'last_name' => 'apellidos',
            'identification' => 'cédula',
            'jersey_number' => 'número de camiseta',
            'position' => 'posición',
            'birth_date' => 'fecha de nacimiento',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'jersey_number.unique' => 'Ese dorsal ya está asignado a otro jugador del equipo.',
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'is_captain' => $this->boolean('is_captain'),
        ]);
    }
}
