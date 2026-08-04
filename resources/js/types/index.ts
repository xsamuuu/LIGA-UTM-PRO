import { type FormDataConvertible } from '@inertiajs/core';
import { LucideIcon } from 'lucide-react';

export interface Auth {
    user: User;
    is_admin: boolean;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    url: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    flash: { success?: string | null };
    [key: string]: unknown;
}

export interface User {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'spectator';
    avatar?: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
}

/* Dominio FutbolPro */

export type TournamentStatus = 'draft' | 'scheduled' | 'in_progress' | 'finished';

export interface TournamentListItem {
    id: number;
    name: string;
    slug: string;
    location: string | null;
    start_date: string | null;
    end_date: string | null;
    status: TournamentStatus;
    status_label: string;
    teams_count: number;
    matches_count: number;
    legs: number;
}

export interface Tournament {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    location: string | null;
    start_date: string | null;
    end_date: string | null;
    status: TournamentStatus;
    status_label: string;
    legs: number;
    points_win: number;
    points_draw: number;
    points_loss: number;
    has_fixture: boolean;
}

export interface TeamSummary {
    id: number;
    name: string;
    short_name: string | null;
    coach: string | null;
    city: string | null;
    color: string | null;
    initials: string;
    players_count: number;
}

export type PlayerPosition = 'portero' | 'defensa' | 'mediocampista' | 'delantero';

export interface PlayerRow {
    id: number;
    first_name: string;
    last_name: string;
    full_name: string;
    identification: string | null;
    jersey_number: number;
    position: PlayerPosition;
    birth_date: string | null;
    is_captain: boolean;
    goals: number;
}

export interface MatchTeam {
    id: number;
    name: string;
    short_name: string | null;
    color: string | null;
}

export interface MatchRow {
    id: number;
    round: number;
    home_team: MatchTeam;
    away_team: MatchTeam;
    home_score: number | null;
    away_score: number | null;
    status: 'scheduled' | 'played' | 'cancelled';
    extra_time: boolean;
    scheduled_at: string | null;
    venue: string | null;
    is_played: boolean;
}

export interface RoundGroup {
    round: number;
    matches: MatchRow[];
}

export type FormResult = 'G' | 'E' | 'P';

export interface StandingRow {
    position: number;
    team_id: number;
    team: string;
    short_name: string | null;
    initials: string;
    color: string | null;
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goals_for: number;
    goals_against: number;
    goal_difference: number;
    points: number;
    form: FormResult[];
}

export interface TournamentSummary {
    teams: number;
    players: number;
    matches_total: number;
    matches_played: number;
    matches_pending: number;
    rounds: number;
    goals: number;
    goals_average: number;
    home_wins: number;
    away_wins: number;
    draws: number;
    clean_sheets: number;
}

export interface ScorerRow {
    player_id: number;
    player: string;
    jersey_number: number;
    team: string;
    total: number;
}

export interface DisciplineRow {
    player_id: number;
    player: string;
    team: string;
    yellow_cards: number;
    red_cards: number;
}

export type MatchEventType = 'goal' | 'own_goal' | 'assist' | 'yellow_card' | 'red_card';

/**
 * Evento editable dentro del formulario de resultado. La firma de índice lo
 * hace compatible con el useForm de Inertia.
 */
export interface MatchEventInput {
    player_id: number;
    type: MatchEventType;
    minute: number | null;
    [key: string]: FormDataConvertible;
}

export interface Squad {
    team_id: number;
    team: string;
    players: { id: number; label: string }[];
}
