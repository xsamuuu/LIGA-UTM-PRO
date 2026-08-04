# LIGA UTM PRO

Sistema web para administrar ligas y torneos de fútbol de la Universidad
Técnica de Manabí. Permite gestionar equipos, jugadores, calendarios,
resultados, posiciones, estadísticas y reportes desde una interfaz en español.

Stack: **Laravel 12 · React 19 · Inertia 2 · Tailwind CSS 4 · SQLite/MySQL**

## Puesta en marcha

```bash
# 1. Dependencias
composer install
npm install

# 2. Configuración
cp .env.example .env
php artisan key:generate

# 3. Migraciones y datos de demostración
php artisan migrate --seed

# 4. Levantar la aplicación (dos terminales)
php artisan serve      # http://127.0.0.1:8000
npm run dev            # Vite en modo desarrollo
```

Para producción: `npm run build` en lugar de `npm run dev`.

### Cuentas de demostración

| Rol           | Correo                      | Contraseña |
| ------------- | --------------------------- | ---------- |
| Administrador | admin@futbolpro.test        | password   |
| Espectador    | espectador@futbolpro.test   | password   |

El seeder crea la **Copa UTM 2026** con 6 equipos, 66 jugadores, el calendario
completo (15 partidos en 5 jornadas) y las tres primeras jornadas jugadas.

## Requisitos funcionales

| Código | Requerimiento                                        | Dónde está implementado                                                        |
| ------ | ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| RF-01  | Registro e inicio de sesión con autenticación segura | Rutas de `routes/auth.php`; contraseñas con bcrypt (12 rondas) y roles en `User::isAdmin()` |
| RF-02  | Crear, modificar y eliminar torneos                  | `TournamentController` + `TournamentRequest`                                    |
| RF-03  | Registrar equipos y jugadores                        | `TeamController`, `PlayerController` + sus Form Requests                        |
| RF-04  | Calendario automático y programación manual          | `FixtureGenerator`, `FixtureController` y formulario de calendario               |
| RF-05  | Registrar resultados de los partidos                 | `MatchController@update` + `MatchResultRequest`                                 |
| RF-06  | Cálculo automático de la tabla de posiciones         | `App\Services\StandingsCalculator`                                              |
| RF-07  | Consultar calendarios, resultados y estadísticas     | `PublicTournamentController` (acceso público), `MatchController@index`, `StatisticsController` |
| RF-08  | Generar reportes del torneo                          | `ReportController` (pantalla, PDF con dompdf y CSV)                             |

### Roles

- **Administrador**: gestiona torneos, equipos, jugadores, calendario y resultados.
- **Espectador**: consulta calendario, posiciones, estadísticas y reportes.
- **Sin sesión**: portada y página pública de cada torneo (`/t/{slug}`).

## Reglas de negocio relevantes

**Calendario (RF-04).** El modo automático usa el método del círculo. Con N
equipos pares se generan N−1 jornadas; con N impares, N jornadas y un equipo
descansa cada una. La localía se alterna entre jornadas y, si el torneo es de
ida y vuelta, la segunda vuelta invierte los cruces. Se pueden seleccionar los
equipos, vueltas, fechas, horarios, separación entre partidos y sede. El modo
manual permite agregar encuentros sin borrar el calendario existente, además
de eliminar partidos individuales o deshacer el calendario completo.

**Tabla de posiciones (RF-06).** No se almacena: se deriva de los partidos
jugados, de modo que corregir un resultado actualiza las posiciones sin dejar
datos inconsistentes. Criterios de desempate, en orden: puntos, diferencia de
goles, goles a favor, enfrentamiento directo (solo cuando el empate es entre dos
equipos), menos goles en contra y orden alfabético. El sistema de puntuación es
configurable por torneo.

**Resultados (RF-05).** El marcador es la fuente de verdad; los goleadores y
las tarjetas son opcionales y alimentan las estadísticas. La validación impide
registrar más goleadores que goles del marcador y rechaza jugadores que no
pertenezcan a ninguno de los dos equipos del partido. Al corregir un resultado,
los eventos anteriores se reemplazan por completo. También se puede indicar si
el partido tuvo tiempo extra.

## Pruebas

```bash
php artisan test        # pruebas unitarias y funcionales
npx tsc --noEmit        # verificación de tipos del frontend
./vendor/bin/pint       # formato PHP
npm run format          # formato del frontend
```

Las pruebas corren sobre SQLite en memoria, así que no afectan la base de datos
de desarrollo. Cubren un requisito funcional por archivo:

| Archivo                                    | Cubre         |
| ------------------------------------------ | ------------- |
| `tests/Feature/TournamentManagementTest.php` | RF-02         |
| `tests/Feature/TeamRosterTest.php`           | RF-03         |
| `tests/Feature/FixtureGenerationTest.php`    | RF-04         |
| `tests/Feature/MatchResultTest.php`          | RF-05, RF-06  |
| `tests/Feature/PublicConsultationTest.php`   | RF-07, RF-08  |

## Estructura

```
app/
  Http/Controllers/    Controladores Inertia y de reportes
  Http/Requests/       Validación de torneos, equipos, jugadores y resultados
  Http/Middleware/     EnsureUserIsAdmin (restringe la gestión al administrador)
  Models/              Tournament, Team, Player, GameMatch, MatchEvent, User
  Services/            FixtureGenerator, StandingsCalculator, TournamentStatistics
resources/
  css/app.css          Paleta e identidad visual (césped y tarjetas del árbitro)
  js/components/futbolpro/   Componentes propios del dominio
  js/pages/            Páginas React por sección
  views/reports/       Plantilla Blade del reporte en PDF
```

> El modelo del partido se llama `GameMatch` porque `match` es palabra reservada
> en PHP 8; la tabla sigue siendo `matches`.

La interfaz está en español, incluidos los mensajes de validación: las
traducciones viven en `lang/es/` (generadas con `laravel-lang/common`).
