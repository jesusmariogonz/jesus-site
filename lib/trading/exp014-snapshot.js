// Snapshot de EXP-014 (3 patas vivas en la cuenta demo de eToro).
// Por ahora este JSON se actualiza A MANO cada vez que alguien lo revisa
// en sesión — todavía no existe la tarea programada diaria (pendiente de
// que el usuario genere el par de llaves x-api-key/x-user-key de eToro,
// ver experiments/EXP-014-etoro-multi-estrategia/LOG.md en pulso-research-lab).
// `generatedAt` dice cuándo se tomó el dato; no se regenera solo.
import data from "./exp014-snapshot.json";

export function getExp014Snapshot() {
  return data;
}
