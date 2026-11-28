import { GAME_ID, MAX_HISTORY_ENTRIES, STORAGE_KEY } from './constants.js';

/**
 * Formatea una fecha como DD/MM/AAAA.
 * @param {Date} date
 * @returns {string}
 */
export function formatDateDDMMYYYY(date = new Date()) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear());
  return `${day}/${month}/${year}`;
}

/**
 * Gestiona la lectura y escritura unificada en LocalStorage bajo `ximena_portfolio_scores_v1`.
 */
export class StorageManager {
  /**
   * Lee el objeto global completo del portafolio de forma segura.
   * @returns {Record<string, any>}
   */
  static readAll() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  /**
   * Obtiene el registro normalizado para `futbol-atari`.
   * @returns {{ bestScore: number, history: Array<{ score: number, mode: string, date: string }> }}
   */
  static getGameRecord() {
    const all = StorageManager.readAll();
    const record = all[GAME_ID];
    if (!record || typeof record !== 'object') {
      return { bestScore: 0, history: [] };
    }

    const bestScore = Number.isFinite(Number(record.bestScore)) ? Math.max(0, Math.floor(Number(record.bestScore))) : 0;
    const history = Array.isArray(record.history)
      ? record.history
          .filter((item) => item && typeof item === 'object')
          .map((item) => ({
            score: Number.isFinite(Number(item.score)) ? Math.max(0, Math.floor(Number(item.score))) : 0,
            mode: item.mode === '2p' ? '2p' : '1p',
            date: typeof item.date === 'string' && item.date.length > 0 ? item.date : formatDateDDMMYYYY(),
          }))
      : [];

    return { bestScore, history };
  }

  /**
   * Registra el resultado de una partida finalizada manteniendo la estructura global intacta.
   * @param {number} score
   * @param {'1p'|'2p'} mode
   * @returns {{ bestScore: number, history: Array<{ score: number, mode: string, date: string }> }}
   */
  static saveMatch(score, mode) {
    const cleanScore = Math.max(0, Math.floor(Number(score) || 0));
    const cleanMode = mode === '2p' ? '2p' : '1p';
    const all = StorageManager.readAll();
    const current = StorageManager.getGameRecord();

    const nextBest = Math.max(current.bestScore, cleanScore);
    const entry = {
      score: cleanScore,
      mode: cleanMode,
      date: formatDateDDMMYYYY(new Date()),
    };

    const nextHistory = [entry, ...current.history].slice(0, MAX_HISTORY_ENTRIES);
    const updatedGameRecord = {
      bestScore: nextBest,
      history: nextHistory,
    };

    all[GAME_ID] = updatedGameRecord;

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch {
      // Ignora restricciones de almacenamiento privado o cuota llena.
    }

    return updatedGameRecord;
  }
}
