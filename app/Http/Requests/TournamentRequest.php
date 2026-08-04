<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class TournamentRequest extends FormRequest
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
        return [
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'description' => ['nullable', 'string', 'max:1000'],
            'location' => ['nullable', 'string', 'max:120'],
            'start_date' => ['required', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'legs' => ['required', 'integer', 'in:1,2'],
            'points_win' => ['required', 'integer', 'min:0', 'max:10'],
            'points_draw' => ['required', 'integer', 'min:0', 'max:10'],
            'points_loss' => ['required', 'integer', 'min:0', 'max:10'],
            'status' => ['required', 'in:draft,scheduled,in_progress,finished'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'name' => 'nombre del torneo',
            'start_date' => 'fecha de inicio',
            'end_date' => 'fecha de fin',
            'legs' => 'número de vueltas',
            'points_win' => 'puntos por victoria',
            'points_draw' => 'puntos por empate',
            'points_loss' => 'puntos por derrota',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'points_draw.max' => 'Los puntos por empate no deberían superar los de victoria.',
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'legs' => (int) $this->input('legs', 1),
            'points_win' => (int) $this->input('points_win', 3),
            'points_draw' => (int) $this->input('points_draw', 1),
            'points_loss' => (int) $this->input('points_loss', 0),
        ]);
    }

    /**
     * Coherencia del sistema de puntuación: ganar debe valer más que empatar,
     * y empatar más que perder.
     */
    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $win = (int) $this->input('points_win');
            $draw = (int) $this->input('points_draw');
            $loss = (int) $this->input('points_loss');

            if ($win <= $draw) {
                $validator->errors()->add('points_win', 'Los puntos por victoria deben ser mayores que los de empate.');
            }

            if ($draw < $loss) {
                $validator->errors()->add('points_draw', 'Los puntos por empate no pueden ser menores que los de derrota.');
            }
        });
    }
}
