<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MatchEvent extends Model
{
    use HasFactory;

    protected $fillable = [
        'match_id',
        'player_id',
        'team_id',
        'type',
        'minute',
    ];

    protected function casts(): array
    {
        return [
            'minute' => 'integer',
        ];
    }

    public function match(): BelongsTo
    {
        return $this->belongsTo(GameMatch::class, 'match_id');
    }

    public function player(): BelongsTo
    {
        return $this->belongsTo(Player::class);
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }

    public function typeLabel(): string
    {
        return match ($this->type) {
            'goal' => 'Gol',
            'own_goal' => 'Autogol',
            'assist' => 'Asistencia',
            'yellow_card' => 'Tarjeta amarilla',
            'red_card' => 'Tarjeta roja',
            default => $this->type,
        };
    }
}
