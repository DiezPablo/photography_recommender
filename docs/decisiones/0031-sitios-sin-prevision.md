# 0031 — Sitios sin previsión en Luz; la noche es una marca, no un modo
Fecha: 2026-12-11 · Estado: vigente (amplía la 0006 y la 0018)
Contexto: el catálogo de Luz son los ~1 500 spots que salen del descubrimiento, todos con previsión, y el cupo
de Open-Meteo ya está al límite (~9 900 de 10 000 llamadas al día). Pablo quiere sumar sitios de cuatro mapas de
fotógrafos y un generador de sitios para nocturna. Si cada sitio nuevo necesitara previsión, no cabría ninguno.
Decisión:
- El catálogo de Luz tiene dos clases: **spots con previsión** (los ≤ 1 500 del descubrimiento) y **sitios sin
  previsión**, que no gastan Open-Meteo y se juzgan por lo que no cambia de un día a otro.
- La noche va dentro de Luz: un sitio (con o sin previsión) puede llevar la **marca de noche**. Los nocturnos sin
  previsión llevan una nota fija de noche (cielo + horizonte sur + acceso), que no es previsión ni nota validada.
- En los sitios nocturnos no hay meteo de ningún tipo: ni previsión, ni climatología, ni enlaces a otro spot
  «para ver las nubes». En su lugar, el pipeline calcula para cada uno, todas las noches de los próximos 12 meses,
  cuándo está el núcleo de la Vía Láctea sobre su horizonte con noche cerrada y sin luna, y hacia dónde mira
  (núcleo y arco). Es cálculo astronómico determinista y sin red (corrección de Pablo, 11-12-2026; spec 028f).
- De mapas de terceros (Google My Maps) solo se guardan coordenadas, nombre limpio y tipo: ni descripciones,
  fotos, enlaces ni autores.
Consecuencias: los candidatos ya no salen solo de Wikidata + OSM (0006). El tope de 1 500 se refiere a los spots
con previsión. Cómo entran los sitios de paisaje de los mapas (amanecer y atardecer) queda abierto (spec 028e).
Un modo Noche aparte queda descartado.
