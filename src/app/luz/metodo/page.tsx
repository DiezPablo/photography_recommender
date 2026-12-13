import TablaFuentes from "@/ui/TablaFuentes";
import Link from "next/link";
import type { Metadata } from "next";
import { cargarPoblaciones } from "@/features/vialactea/datos";

export const metadata: Metadata = { title: "Método" };

export default function Acerca() {
  // cifras de la calibración publicada; las fijas son solo el respaldo si no hay fichero
  const cal = cargarPoblaciones()?.modelo.calibracion;
  const pm1 = Math.round(cal?.pct_pm1 ?? 92);
  const exacto = Math.round(cal?.pct_exacto ?? 45);
  return (
    <main className="prosa">
      <h1>Cómo se puntúa</h1>
      <nav className="indice" aria-label="En esta página">
        <p className="rotulo">En esta página</p>
        <ol>
          <li>
            <a href="#amanecer-atardecer">Amanecer y atardecer: el camino de la luz</a>
          </li>
          <li>
            <a href="#luna">Luna sobre el paisaje</a>
          </li>
          <li>
            <a href="#noche">Noche estrellada y Vía Láctea</a>
          </li>
          <li>
            <a href="#niebla">Niebla y mar de nubes</a>
          </li>
          <li>
            <a href="#fiabilidad">Fiabilidad y confianza</a>
          </li>
          <li>
            <a href="#habitual">Más allá de cinco días: lo habitual</a>
          </li>
          <li>
            <a href="#objeto">La luna o la Vía Láctea sobre un objeto</a>
          </li>
          <li>
            <a href="#validacion">Cómo se ha validado</a>
          </li>
          <li>
            <a href="#fuentes">Fuentes</a>
          </li>
        </ol>
      </nav>

      <p>
        Cada spot recibe cada día una nota de 0 a 10 para cinco salidas: amanecer, atardecer, noche estrellada / Vía
        Láctea, niebla o mar de nubes y salida o puesta de la luna. Los modelos se basan en cómo trabajan los servicios
        especializados (Sunsethue, Astrospheric), en la física del color del cielo (NOAA) y en lo que repiten los
        fotógrafos, y están contrastados con datos históricos. En la ficha de cada spot verás qué ha sumado y qué ha
        restado: el desglose suma exactamente la nota.
      </p>

      <h2 id="amanecer-atardecer">Amanecer y atardecer: el camino de la luz</h2>
      <p>
        Para que el cielo se encienda hacen falta nubes que reflejen la luz y que la luz les llegue. Se evalúa el
        momento de más color: 15 minutos antes de salir el sol y 15 después de ponerse.
      </p>
      <ul>
        <li>
          <strong>Base 3</strong>: luz rasante del sol, si llega.
        </li>
        <li>
          <strong>Lienzo</strong> (hasta +7): nubes altas y medias sobre ti (60 %) y a 15-40 km hacia el sol (40 %). Lo
          ideal es un 40-70 %; una capa completa todavía puede “bañar de rojo” el cielo si la luz entra por debajo. Las
          nubes altas (cirros) cuentan el doble que las medias, que en los modelos suelen ser altostratos grises.
        </li>
        <li>
          <strong>Camino del sol</strong>: nubes bajas a 15, 40, 80 y 150 km en la dirección del sol. Un banco de nubes
          bajas a 30-50 km basta para que no se encienda nada. Una capa media espesa lejos también corta la luz a las
          nubes altas.
        </li>
        <li>
          <strong>Nubes bajas sobre ti</strong>: tapan el lienzo.
        </li>
        <li>
          <strong>Aire</strong>: el aire limpio da colores vivos. Los aerosoles y sobre todo la <strong>calima</strong>{" "}
          (polvo del Sáhara) los apagan y velan el sol; la humedad alta resta; tras la lluvia el aire está lavado y
          suma.
        </li>
        <li>
          <strong>Lluvia</strong> en el momento, visibilidad, y reflejos en el agua si no hay viento.
        </li>
        <li>
          <strong>Relieve</strong>: con el modelo digital del terreno se calcula el horizonte real de cada spot. Si una
          montaña tapa el sol, se esconde antes (verás la hora real) y se pierden la luz rasante y el color del cielo
          bajo.
        </li>
      </ul>

      <h2 id="luna">Luna sobre el paisaje</h2>
      <p>
        La foto de la luna grande saliendo (o poniéndose) en el crepúsculo: puntúa cuando la luna está casi llena, asoma
        sobre el relieve con el sol entre 6° bajo el horizonte y 2° sobre él (el paisaje aún tiene luz y la exposición
        se equilibra) y no hay nubes bajas en su dirección.
      </p>

      <h2 id="noche">Noche estrellada y Vía Láctea</h2>
      <ul>
        <li>
          Se puntúa cada hora de noche astronómica (nubes y luz de luna) y cuenta la{" "}
          <strong>mejor ventana de 3 horas</strong>: no hace falta que toda la noche sea buena.
        </li>
        <li>
          <strong>Transparencia</strong>: vapor de agua en la columna, aerosoles y humedad. Más que el “seeing”, es lo
          que importa para la Vía Láctea.
        </li>
        <li>
          <strong>Contaminación lumínica</strong> del spot según el{" "}
          <a href="https://djlorenz.github.io/astronomy/lp/">atlas mundial de D. Lorenz (2025)</a>, y la{" "}
          <strong>cúpula de luz</strong> de las ciudades en la dirección en la que mirarás: hacia el núcleo de la Vía
          Láctea en temporada, o hacia el sur. El Bortle que se muestra es una equivalencia aproximada.
        </li>
        <li>
          <strong>Cielo de un punto cualquiera</strong> (en{" "}
          <Link href="/luz/via-lactea">La Vía Láctea desde un punto</Link>
          ): si hay un spot del catálogo a 15 km o menos, mandan su Bortle y el atlas. Si no, lo estimamos: sumamos la
          luz de cada pueblo y ciudad de más de 1 000 habitantes según su población y su distancia (ley de Walker, con
          poblaciones de GeoNames), calibrada con el atlas en los spots. La estimación acierta ±1 clase en el {pm1} % de
          ellos y la clase exacta en el {exacto} %: es una estimación propia, no una medición, y la cúpula de luz hacia
          el sur sale siempre de ella.
        </li>
        <li>
          Suma si el núcleo de la Vía Láctea está alto sin luna; restan las rachas de viento; aviso de rocío si la
          temperatura se acerca al punto de rocío.
        </li>
      </ul>

      <h2 id="niebla">Niebla y mar de nubes</h2>
      <ul>
        <li>
          <strong>Niebla en el spot</strong>: probabilidad calibrada con 10 años de observaciones de los aeropuertos de
          Madrid. Lo que de verdad la anuncia es la humedad máxima de madrugada (por encima del 85 %) y que el viento
          baje de unos 6 km/h; desaparece hacia 20 km/h. Ni con el aire saturado es segura: el máximo histórico es de ~1
          de cada 2 madrugadas, así que un 50 % ya es una nota de 9. Fotogénica en embalses, ríos o bosques; en un
          mirador o una cumbre significa estar dentro de la nube y resta.
        </li>
        <li>
          <strong>Mar de nubes</strong>: con el perfil vertical del modelo (temperatura, humedad y nubes por niveles) en
          el llano se calcula el techo de la capa de nubes bajas y si hay inversión térmica encima. Si el spot queda por
          encima del techo y fuera de la niebla, es candidato a mar de nubes.
        </li>
      </ul>

      <h2 id="fiabilidad">Fiabilidad y confianza</h2>
      <p>
        La previsión cubre 5 días: las nubes se predicen bien a 1-2 días, regular al tercero y mal después. Además, cada
        nota se recalcula con las nubes de un segundo modelo (ECMWF): si las dos notas difieren mucho, verás “previsión
        dudosa”. Los datos se recalculan dos veces al día (madrugada y mediodía), lo que permite el servicio gratuito de
        previsión para toda España.
      </p>

      <h2 id="habitual">Más allá de cinco días: lo habitual</h2>
      <p>
        Para una fecha sin previsión, <Link href="/luz/habitual">lo habitual</Link> ordena los spots por dos cosas que
        no dependen del día: cuántos amaneceres, atardeceres o noches de ese mes salieron buenos en su zona entre 2021 y
        2025 (ERA5) y lo que da de sí el lugar. Esto último se mide de 0 a 10 con los mismos factores que la previsión:
        el relieve hacia donde sale o se pone el sol ese mes (cambia unos 60° entre junio y diciembre) y, de noche, la
        oscuridad del cielo y si el sur, por donde pasa la Vía Láctea, está despejado. El porcentaje que ves es el
        producto de las dos. Sirve para elegir zona y lugar, no para saber cómo saldrá un día concreto: no es una nota
        ni está validado como tal.
      </p>

      <h2 id="objeto">La luna o la Vía Láctea sobre un objeto</h2>
      <p>
        Con la luna llena, <Link href="/luz/alinear">Sobre un objeto</Link> busca en los próximos doce meses las salidas
        y puestas de la luna casi llena (85 % o más) con el sol entre 12° bajo el horizonte y 8° sobre él. Para cada una
        y cada distancia, calcula a qué altura se ve lo alto del objeto (con la curvatura de la Tierra y la refracción),
        el minuto en que la luna queda apoyada encima y el punto justo enfrente, en la dirección contraria a la luna. La
        posición de la luna es la de Astronomy Engine, contrastada con astropy. Solo es geometría: no sabe si algo tapa
        la vista entre medias.
      </p>
      <p>
        Con el núcleo de la Vía Láctea (Sagitario A*), la cuenta es otra: es un punto fijo del cielo que cada noche pasa
        por los mismos rumbos a la misma altura, unos cuatro minutos antes. Para cada rumbo por el que pasa a 10° o más,
        sale la altura, una distancia propuesta (lo alto del objeto a un tercio de la altura del núcleo) y las noches de
        los próximos doce meses en que, a esa hora, el sol está a 18° o más bajo el horizonte y la luna no está o casi
        no luce. El cielo de la zona es el del spot más cercano del catálogo.
      </p>

      <h2 id="validacion">Cómo se ha validado</h2>
      <ul>
        <li>
          Sol, luna y Vía Láctea: contrastados con el Observatorio Naval de EE. UU. y astropy (minutos y décimas de
          grado).
        </li>
        <li>
          Niebla: 11 792 madrugadas de 2016-2025 en Barajas, Getafe, Cuatro Vientos y Torrejón. El modelo distingue las
          madrugadas con niebla con un AUC de 0,92 (1 sería perfecto, 0,5 el azar).
        </li>
        <li>
          Amanecer y atardecer: días con fotos de puestas y salidas de sol de Madrid y la Sierra en Wikimedia Commons
          frente al resto del mismo mes, con el tiempo real de 2016-2025. El modelo nuevo los separa mejor que el
          anterior (AUC 0,60 frente a 0,56; en amanecer 0,66). Es una señal ruidosa: también se fotografían puestas
          mediocres.
        </li>
      </ul>

      <h2 id="fuentes">Fuentes</h2>
      <TablaFuentes modo="luz" />
      <p className="nota-pie">
        Las del modo Fauna, en <Link href="/fuentes">Fuentes y licencias</Link>.
      </p>
    </main>
  );
}
