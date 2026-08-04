<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <title>Reporte del torneo {{ $tournament->name }}</title>
    <style>
        * { font-family: DejaVu Sans, sans-serif; }
        body { font-size: 10px; color: #111827; margin: 0; }
        h1 { font-size: 18px; margin: 0 0 2px; color: #14532d; }
        h2 { font-size: 12px; margin: 18px 0 6px; color: #14532d; border-bottom: 1px solid #d1d5db; padding-bottom: 3px; }
        .meta { color: #6b7280; font-size: 9px; }
        table { width: 100%; border-collapse: collapse; margin-top: 4px; }
        th, td { border: 1px solid #e5e7eb; padding: 4px 6px; text-align: left; }
        th { background: #f0fdf4; font-size: 9px; text-transform: uppercase; letter-spacing: 0.03em; }
        td.num, th.num { text-align: center; }
        .cards { width: 100%; margin-top: 8px; }
        .cards td { border: 1px solid #e5e7eb; text-align: center; padding: 8px 4px; }
        .cards .value { font-size: 15px; font-weight: bold; color: #14532d; }
        .cards .label { font-size: 8px; color: #6b7280; text-transform: uppercase; }
        .footer { margin-top: 20px; font-size: 8px; color: #9ca3af; text-align: center; }
        .leader { background: #f0fdf4; font-weight: bold; }
    </style>
</head>
<body>
    <h1>{{ $tournament->name }}</h1>
    <p class="meta">
        {{ $tournament->location ?: 'Sede no especificada' }} &middot;
        {{ $tournament->start_date?->format('d/m/Y') }}
        @if ($tournament->end_date) &ndash; {{ $tournament->end_date->format('d/m/Y') }} @endif
        &middot; Estado: {{ $tournament->statusLabel() }}
    </p>

    <table class="cards">
        <tr>
            <td><div class="value">{{ $summary['teams'] }}</div><div class="label">Equipos</div></td>
            <td><div class="value">{{ $summary['players'] }}</div><div class="label">Jugadores</div></td>
            <td><div class="value">{{ $summary['matches_played'] }}/{{ $summary['matches_total'] }}</div><div class="label">Partidos jugados</div></td>
            <td><div class="value">{{ $summary['goals'] }}</div><div class="label">Goles</div></td>
            <td><div class="value">{{ $summary['goals_average'] }}</div><div class="label">Goles/partido</div></td>
        </tr>
    </table>

    <h2>Tabla de posiciones</h2>
    <table>
        <thead>
            <tr>
                <th class="num">#</th>
                <th>Equipo</th>
                <th class="num">PJ</th>
                <th class="num">G</th>
                <th class="num">E</th>
                <th class="num">P</th>
                <th class="num">GF</th>
                <th class="num">GC</th>
                <th class="num">DG</th>
                <th class="num">Pts</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($standings as $row)
                <tr @class(['leader' => $loop->first])>
                    <td class="num">{{ $row['position'] }}</td>
                    <td>{{ $row['team'] }}</td>
                    <td class="num">{{ $row['played'] }}</td>
                    <td class="num">{{ $row['won'] }}</td>
                    <td class="num">{{ $row['drawn'] }}</td>
                    <td class="num">{{ $row['lost'] }}</td>
                    <td class="num">{{ $row['goals_for'] }}</td>
                    <td class="num">{{ $row['goals_against'] }}</td>
                    <td class="num">{{ $row['goal_difference'] > 0 ? '+' : '' }}{{ $row['goal_difference'] }}</td>
                    <td class="num">{{ $row['points'] }}</td>
                </tr>
            @empty
                <tr><td colspan="10">Aún no hay equipos registrados.</td></tr>
            @endforelse
        </tbody>
    </table>

    <h2>Goleadores</h2>
    <table>
        <thead>
            <tr><th class="num">#</th><th>Jugador</th><th>Equipo</th><th class="num">Goles</th></tr>
        </thead>
        <tbody>
            @forelse ($scorers as $index => $scorer)
                <tr>
                    <td class="num">{{ $index + 1 }}</td>
                    <td>{{ $scorer['player'] }}</td>
                    <td>{{ $scorer['team'] }}</td>
                    <td class="num">{{ $scorer['total'] }}</td>
                </tr>
            @empty
                <tr><td colspan="4">No se han registrado goleadores.</td></tr>
            @endforelse
        </tbody>
    </table>

    <h2>Disciplina</h2>
    <table>
        <thead>
            <tr><th>Jugador</th><th>Equipo</th><th class="num">Amarillas</th><th class="num">Rojas</th></tr>
        </thead>
        <tbody>
            @forelse ($discipline as $row)
                <tr>
                    <td>{{ $row['player'] }}</td>
                    <td>{{ $row['team'] }}</td>
                    <td class="num">{{ $row['yellow_cards'] }}</td>
                    <td class="num">{{ $row['red_cards'] }}</td>
                </tr>
            @empty
                <tr><td colspan="4">Sin tarjetas registradas.</td></tr>
            @endforelse
        </tbody>
    </table>

    <h2>Resultados</h2>
    <table>
        <thead>
            <tr><th class="num">Jornada</th><th>Fecha</th><th>Local</th><th class="num">Marcador</th><th>Visitante</th></tr>
        </thead>
        <tbody>
            @forelse ($results as $result)
                <tr>
                    <td class="num">{{ $result['round'] }}</td>
                    <td>{{ $result['date'] }}</td>
                    <td>{{ $result['home'] }}</td>
                    <td class="num">{{ $result['score'] }}</td>
                    <td>{{ $result['away'] }}</td>
                </tr>
            @empty
                <tr><td colspan="5">Todavía no hay partidos jugados.</td></tr>
            @endforelse
        </tbody>
    </table>

    <p class="footer">FutbolPro &middot; Reporte generado el {{ $generatedAt }}</p>
</body>
</html>
