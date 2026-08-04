<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Restringe la gestión del torneo al rol administrador (RF-02 a RF-05, RNF-03).
 */
class EnsureUserIsAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless($request->user()?->isAdmin(), 403, 'Solo el administrador del torneo puede realizar esta acción.');

        return $next($request);
    }
}
