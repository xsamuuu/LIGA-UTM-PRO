<?php

namespace App\Http\Controllers;

use App\Models\Tournament;
use App\Services\StandingsCalculator;
use App\Services\TournamentStatistics;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Response as HttpResponse;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * RF-08: generación de reportes del torneo (pantalla, PDF y CSV).
 */
class ReportController extends Controller
{
    public function index(Tournament $tournament, StandingsCalculator $standings, TournamentStatistics $statistics): Response
    {
        return Inertia::render('reports/index', [
            'tournament' => [
                'id' => $tournament->id,
                'name' => $tournament->name,
                'location' => $tournament->location,
                'start_date' => $tournament->start_date?->format('d/m/Y'),
                'end_date' => $tournament->end_date?->format('d/m/Y'),
                'status_label' => $tournament->statusLabel(),
            ],
            'summary' => $statistics->summary($tournament),
            'standings' => $standings->calculate($tournament),
            'scorers' => $statistics->topScorers($tournament, 5),
            'results' => $this->playedResults($tournament),
        ]);
    }

    /**
     * Reporte general del torneo en PDF.
     */
    public function pdf(Tournament $tournament, StandingsCalculator $standings, TournamentStatistics $statistics): HttpResponse
    {
        $pdf = Pdf::loadView('reports.tournament', [
            'tournament' => $tournament,
            'summary' => $statistics->summary($tournament),
            'standings' => $standings->calculate($tournament),
            'scorers' => $statistics->topScorers($tournament, 10),
            'discipline' => $statistics->disciplinary($tournament, 10),
            'results' => $this->playedResults($tournament),
            'generatedAt' => now()->format('d/m/Y H:i'),
        ])->setPaper('a4');

        return $pdf->download("reporte-{$tournament->slug}.pdf");
    }

    /**
     * Tabla de posiciones en CSV para análisis externo.
     */
    public function csv(Tournament $tournament, StandingsCalculator $standings): StreamedResponse
    {
        $rows = $standings->calculate($tournament);
        $filename = "posiciones-{$tournament->slug}.csv";

        return response()->streamDownload(function () use ($rows) {
            $handle = fopen('php://output', 'w');

            // BOM para que Excel reconozca los acentos en UTF-8.
            fwrite($handle, "\xEF\xBB\xBF");
            fputcsv($handle, ['Pos', 'Equipo', 'PJ', 'G', 'E', 'P', 'GF', 'GC', 'DG', 'Pts'], ';');

            foreach ($rows as $row) {
                fputcsv($handle, [
                    $row['position'],
                    $row['team'],
                    $row['played'],
                    $row['won'],
                    $row['drawn'],
                    $row['lost'],
                    $row['goals_for'],
                    $row['goals_against'],
                    $row['goal_difference'],
                    $row['points'],
                ], ';');
            }

            fclose($handle);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function playedResults(Tournament $tournament): array
    {
        return $tournament->matches()
            ->played()
            ->with(['homeTeam:id,name', 'awayTeam:id,name'])
            ->get()
            ->map(fn ($match) => [
                'round' => $match->round,
                'home' => $match->homeTeam->name,
                'away' => $match->awayTeam->name,
                'score' => $match->scoreline(),
                'date' => $match->scheduled_at?->format('d/m/Y'),
            ])
            ->all();
    }
}
