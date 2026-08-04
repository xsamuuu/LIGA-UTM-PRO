<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Team extends Model
{
    use HasFactory;

    protected $fillable = [
        'tournament_id',
        'name',
        'short_name',
        'coach',
        'city',
        'color',
    ];

    public function tournament(): BelongsTo
    {
        return $this->belongsTo(Tournament::class);
    }

    public function players(): HasMany
    {
        return $this->hasMany(Player::class)->orderBy('jersey_number');
    }

    public function homeMatches(): HasMany
    {
        return $this->hasMany(GameMatch::class, 'home_team_id');
    }

    public function awayMatches(): HasMany
    {
        return $this->hasMany(GameMatch::class, 'away_team_id');
    }

    /**
     * Iniciales usadas como escudo cuando el equipo no tiene logo.
     */
    public function initials(): string
    {
        if ($this->short_name) {
            return mb_strtoupper(mb_substr($this->short_name, 0, 3));
        }

        $words = preg_split('/\s+/', trim($this->name)) ?: [];
        $initials = collect($words)->take(3)->map(fn ($w) => mb_substr($w, 0, 1))->implode('');

        return mb_strtoupper($initials ?: mb_substr($this->name, 0, 2));
    }
}
