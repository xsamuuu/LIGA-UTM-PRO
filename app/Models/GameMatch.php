<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Partido del torneo. Se llama GameMatch porque «match» es palabra
 * reservada en PHP 8; la tabla sigue siendo `matches`.
 */
class GameMatch extends Model
{
    use HasFactory;

    protected $table = 'matches';

    protected $fillable = [
        'tournament_id',
        'round',
        'home_team_id',
        'away_team_id',
        'scheduled_at',
        'venue',
        'home_score',
        'away_score',
        'status',
        'extra_time',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'scheduled_at' => 'datetime',
            'round' => 'integer',
            'home_score' => 'integer',
            'away_score' => 'integer',
            'extra_time' => 'boolean',
        ];
    }

    public function tournament(): BelongsTo
    {
        return $this->belongsTo(Tournament::class);
    }

    public function homeTeam(): BelongsTo
    {
        return $this->belongsTo(Team::class, 'home_team_id');
    }

    public function awayTeam(): BelongsTo
    {
        return $this->belongsTo(Team::class, 'away_team_id');
    }

    public function events(): HasMany
    {
        return $this->hasMany(MatchEvent::class, 'match_id')->orderBy('minute');
    }

    public function scopePlayed(Builder $query): Builder
    {
        return $query->where('status', 'played')
            ->whereNotNull('home_score')
            ->whereNotNull('away_score');
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'scheduled');
    }

    public function isPlayed(): bool
    {
        return $this->status === 'played' && $this->home_score !== null && $this->away_score !== null;
    }

    /**
     * Marcador en formato «2 - 1», o guion cuando aún no se juega.
     */
    public function scoreline(): string
    {
        return $this->isPlayed() ? "{$this->home_score} - {$this->away_score}" : '– –';
    }

    /**
     * Id del equipo ganador; null si empató o no se ha jugado.
     */
    public function winnerTeamId(): ?int
    {
        if (! $this->isPlayed() || $this->home_score === $this->away_score) {
            return null;
        }

        return $this->home_score > $this->away_score ? $this->home_team_id : $this->away_team_id;
    }
}
