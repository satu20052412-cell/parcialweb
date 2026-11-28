/**
 * Constantes globales de simulación, geometría y persistencia para Fútbol 2D Atari.
 */

export const CANVAS_WIDTH = 900;
export const CANVAS_HEIGHT = 540;

export const FIELD = Object.freeze({
  LEFT: 46,
  RIGHT: 854,
  TOP: 24,
  BOTTOM: 516,
  CENTER_X: 450,
  CENTER_Y: 270,
  GOAL_TOP: 188,
  GOAL_BOTTOM: 352,
  GOAL_DEPTH: 34,
  POST_RADIUS: 6,
});

export const BALL_CONFIG = Object.freeze({
  RADIUS: 10,
  MAX_SPEED: 760,
  MIN_HIT_SPEED: 250,
  BASE_HIT_SPEED: 380,
  DAMPING_PER_SEC: 0.68,
  STOP_THRESHOLD: 8,
  WALL_RESTITUTION: 0.88,
  POST_RESTITUTION: 0.9,
  NET_RESTITUTION: 0.35,
  MOMENTUM_TRANSFER: 0.55,
});

export const PLAYER_CONFIG = Object.freeze({
  KEEPER_WIDTH: 18,
  KEEPER_HEIGHT: 62,
  KEEPER_SPEED: 300,
  STRIKER_WIDTH: 20,
  STRIKER_HEIGHT: 54,
  STRIKER_SPEED: 355,
});

export const GameState = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GOAL_SCORED: 'GOAL_SCORED',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});

export const STORAGE_KEY = 'ximena_portfolio_scores_v1';
export const GAME_ID = 'futbol-atari';
export const MAX_HISTORY_ENTRIES = 8;
export const MAX_DELTA_TIME = 0.05;
export const GOAL_CELEBRATION_DURATION = 1.6;
