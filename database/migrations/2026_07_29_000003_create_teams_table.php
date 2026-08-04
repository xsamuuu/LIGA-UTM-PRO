<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * RF-03: el sistema permitirá registrar equipos.
     */
    public function up(): void
    {
        Schema::create('teams', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tournament_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('short_name', 10)->nullable();
            $table->string('coach')->nullable();
            $table->string('city')->nullable();
            $table->string('color', 7)->nullable();
            $table->timestamps();

            // Dentro de un mismo torneo el nombre del equipo no puede repetirse.
            $table->unique(['tournament_id', 'name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('teams');
    }
};
