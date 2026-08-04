<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TeamRequest extends FormRequest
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
        $tournamentId = $this->route('tournament')->id;
        $teamId = $this->route('team')?->id;

        return [
            'name' => [
                'required', 'string', 'min:2', 'max:80',
                // El nombre debe ser único dentro del torneo, no globalmente.
                Rule::unique('teams', 'name')
                    ->where(fn ($query) => $query->where('tournament_id', $tournamentId))
                    ->ignore($teamId),
            ],
            'short_name' => ['nullable', 'string', 'max:10'],
            'coach' => ['nullable', 'string', 'max:80'],
            'city' => ['nullable', 'string', 'max:80'],
            'color' => ['nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'name' => 'nombre del equipo',
            'short_name' => 'nombre corto',
            'coach' => 'entrenador',
            'city' => 'ciudad',
            'color' => 'color',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.unique' => 'Ya existe un equipo con ese nombre en este torneo.',
            'color.regex' => 'El color debe estar en formato hexadecimal, por ejemplo #1D4ED8.',
        ];
    }
}
