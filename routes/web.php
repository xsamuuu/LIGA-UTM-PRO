<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FixtureController;
use App\Http\Controllers\MatchController;
use App\Http\Controllers\PlayerController;
use App\Http\Controllers\PublicTournamentController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\StandingsController;
use App\Http\Controllers\StatisticsController;
use App\Http\Controllers\TeamController;
use App\Http\Controllers\TournamentController;
use Illuminate\Support\Facades\Route;

/*
 * Consulta pública (RF-07): calendario, resultados y estadísticas sin iniciar sesión.
 */
Route::get('/', [PublicTournamentController::class, 'index'])->name('home');
Route::get('t/{tournament:slug}', [PublicTournamentController::class, 'show'])->name('public.tournament');

/*
 * Área autenticada (RF-01).
 */
Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // Consultas de solo lectura disponibles para cualquier usuario autenticado.
    Route::get('torneos', [TournamentController::class, 'index'])->name('tournaments.index');
    Route::get('torneos/{tournament}', [TournamentController::class, 'show'])->name('tournaments.show');
    Route::get('torneos/{tournament}/equipos', [TeamController::class, 'index'])->name('tournaments.teams.index');
    Route::get('torneos/{tournament}/equipos/{team}', [TeamController::class, 'show'])->name('tournaments.teams.show');
    Route::get('torneos/{tournament}/calendario', [MatchController::class, 'index'])->name('tournaments.matches.index');
    Route::get('torneos/{tournament}/posiciones', [StandingsController::class, 'index'])->name('tournaments.standings');
    Route::get('torneos/{tournament}/estadisticas', [StatisticsController::class, 'index'])->name('tournaments.statistics');

    // Reportes (RF-08).
    Route::get('torneos/{tournament}/reporte', [ReportController::class, 'index'])->name('tournaments.report');
    Route::get('torneos/{tournament}/reporte/pdf', [ReportController::class, 'pdf'])->name('tournaments.report.pdf');
    Route::get('torneos/{tournament}/reporte/csv', [ReportController::class, 'csv'])->name('tournaments.report.csv');

    /*
     * Gestión restringida al administrador (RF-02 a RF-05).
     */
    Route::middleware('admin')->group(function () {
        Route::get('gestion/torneos/nuevo', [TournamentController::class, 'create'])->name('tournaments.create');
        Route::post('gestion/torneos', [TournamentController::class, 'store'])->name('tournaments.store');
        Route::get('gestion/torneos/{tournament}/editar', [TournamentController::class, 'edit'])->name('tournaments.edit');
        Route::put('gestion/torneos/{tournament}', [TournamentController::class, 'update'])->name('tournaments.update');
        Route::delete('gestion/torneos/{tournament}', [TournamentController::class, 'destroy'])->name('tournaments.destroy');

        Route::post('gestion/torneos/{tournament}/equipos', [TeamController::class, 'store'])->name('tournaments.teams.store');
        Route::put('gestion/torneos/{tournament}/equipos/{team}', [TeamController::class, 'update'])->name('tournaments.teams.update');
        Route::delete('gestion/torneos/{tournament}/equipos/{team}', [TeamController::class, 'destroy'])->name('tournaments.teams.destroy');

        Route::post('gestion/torneos/{tournament}/equipos/{team}/jugadores', [PlayerController::class, 'store'])->name('tournaments.players.store');
        Route::put('gestion/torneos/{tournament}/equipos/{team}/jugadores/{player}', [PlayerController::class, 'update'])->name('tournaments.players.update');
        Route::delete('gestion/torneos/{tournament}/equipos/{team}/jugadores/{player}', [PlayerController::class, 'destroy'])->name('tournaments.players.destroy');

        Route::post('gestion/torneos/{tournament}/calendario', [FixtureController::class, 'store'])->name('tournaments.fixture.store');
        Route::delete('gestion/torneos/{tournament}/calendario', [FixtureController::class, 'destroy'])->name('tournaments.fixture.destroy');

        Route::get('gestion/torneos/{tournament}/partidos/{match}/resultado', [MatchController::class, 'edit'])->name('tournaments.matches.edit');
        Route::put('gestion/torneos/{tournament}/partidos/{match}', [MatchController::class, 'update'])->name('tournaments.matches.update');
        Route::delete('gestion/torneos/{tournament}/partidos/{match}', [MatchController::class, 'destroy'])->name('tournaments.matches.destroy');
    });
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
