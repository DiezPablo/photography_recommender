// Especies sensibles a la molestia o al expolio (decisión 0011): nunca se destacan en un lugar ni se da nada reciente
// con ubicación. Une las listas del pipeline (rasante/fauna/inat_espana.py: SENSIBLES y ebird_especies.py:
// AVES_SENSIBLES); si cambian allí, cámbialas aquí. Sin `server-only`: lo usan servidor y pruebas.
export const SENSIBLES = new Set([
  "Lynx pardinus",
  "Ursus arctos",
  "Canis lupus",
  "Galemys pyrenaicus",
  "Testudo graeca",
  "Testudo hermanni",
  "Mustela lutreola",
  "Aquila adalberti",
  "Aquila fasciata",
  "Tetrao urogallus",
  "Gypaetus barbatus",
  "Ciconia nigra",
  "Chlamydotis undulata",
]);

export const esSensible = (cientifico: string | null | undefined): boolean => !!cientifico && SENSIBLES.has(cientifico);
