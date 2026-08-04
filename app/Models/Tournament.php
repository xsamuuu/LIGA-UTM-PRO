<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Support\Str;

class Tournament extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'description',
        'location',
        'start_date',
        'end_date',
        'legs',
        'points_win',
        'points_draw',
        'points_loss',
        'status',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'end_date' => 'date',
            'legs' => 'integer',
            'points_win' => 'integer',
            'points_draw' => 'integer',
            'points_loss' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $tournament) {
            $tournament->slug ??= static::uniqueSlug($tournament->name);
        });

        static::updating(function (self $tournament) {
            if ($tournament->isDirty('name')) {
                $tournament->slug = static::uniqueSlug($tournament->name, $tournament->id);
            }
        });
    }

    /**
     * Genera un slug único agregando un sufijo numérico si ya existe.
     */
    public static function uniqueSlug(string $name, ?int $ignoreId = null): string
    {
        $base = Str::slug($name) ?: 'torneo';
        $slug = $base;
        $suffix = 2;

        while (static::where('slug', $slug)->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))->exists()) {
            $slug = "{$base}-{$suffix}";
            $suffix++;
        }

        return $slug;
    }

    public function teams(): HasMany
    {
        return $this->hasMany(Team::class)->orderBy('name');
    }

    public function matches(): HasMany
    {
        return $this->hasMany(GameMatch::class)->orderBy('round')->orderBy('scheduled_at');
    }

    public function players(): HasManyThrough
    {
        return $this->hasManyThrough(Player::class, Team::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Un torneo ya tiene calendario cuando existe al menos un partido.
     */
    public function hasFixture(): bool
    {
        return $this->matches()->exists();
    }

    public function statusLabel(): string
    {
        return match ($this->status) {
            'draft' => 'Borrador',
            'scheduled' => 'Calendario generado',
            'in_progress' => 'En curso',
            'finished' => 'Finalizado',
            default => $this->status,
        };
    }
}
