<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * RF-03: el sistema permitirá registrar jugadores.
     */
    public function up(): void
    {
        Schema::create('players', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_id')->constrained()->cascadeOnDelete();
            $table->string('first_name');
            $table->string('last_name');
            $table->string('identification', 20)->nullable();
            $table->unsignedTinyInteger('jersey_number');
            $table->enum('position', ['portero', 'defensa', 'mediocampista', 'delantero']);
            $table->date('birth_date')->nullable();
            $table->boolean('is_captain')->default(false);
            $table->timestamps();

            // Un dorsal no puede repetirse dentro del mismo equipo.
            $table->unique(['team_id', 'jersey_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('players');
    }
};
