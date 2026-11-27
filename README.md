# 🦆 Pato Cinema

Tu videoclub inmersivo para cinéfilos. Salas 3D ambientadas por **época, director, actor, género, país, idioma, premio y productora**, fichas completas, reseñas, retos, recomendador, ruleta y reproductor con **modo TV retro**.

Funciona en PC, móvil y tablet, y se instala como app (PWA).

## Arrancar

- **Desde el escritorio:** doble clic en el acceso directo **Pato Cinema** (icono del pato). Abre la app en su propia ventana, sin consola. La primera vez compila la app si hace falta.
- Si cambias el código, ejecuta `npm run build` para que el acceso directo use la versión nueva.
- **Modo desarrollo:** doble clic en `Abrir Pato Cinema.bat`.
- O en una terminal: `npm install` (solo la primera vez) y luego `npm run dev`.
- Abre `http://localhost:5173`. Desde el móvil o la tablet (misma WiFi) usa la dirección **Network** que muestra la terminal.

Para tenerla siempre disponible desde cualquier sitio: `npm run build` y sube la carpeta `dist/` a cualquier hosting estático (Netlify, Vercel, Cloudflare Pages, GitHub Pages). Luego, en el móvil: *Añadir a pantalla de inicio*.

## Cómo se usa el videoclub 3D

- Al abrir la app entras al **vestíbulo de cine 360°**: estás en el centro y te rodean las puertas de cada sala (Años, Décadas, Géneros, Directores, Actores, Países, Idiomas, Premios, Productoras, Cinemateca libre), la **taquilla** (Mis alquileres) y el **mostrador de palomitas** donde atiende Pato (Pato elige). Arrastra o usa las flechas laterales para girar; toca una puerta para entrar.
- Dentro de cada sala hay pasillos con góndolas y estanterías de pared; **cada estantería tiene su letrero** (un director, un año, un país…) y cada góndola un cartel de "Pasillo N" con lo que contiene.
- **Arrastrar** = mirar · **clic/toque en el suelo** = caminar · **clic en una estantería** = acercarte · **clic en una cinta** = sacarla · **Directorio** = ir directo a cualquier estantería · botón de cuadrícula = ver la sala como lista.
- **Alquilar** una cinta la lleva a *Mi club → Mis alquileres*, con ticket, fecha de devolución (3 días) y botón para devolverla.

## De dónde salen las películas

| Fuente | Qué aporta | ¿Hace falta algo? |
|---|---|---|
| **Wikidata + Wikipedia** | Cientos de miles de películas y series: pósters originales, reparto, equipo, premios, nominaciones, puntuaciones (Rotten Tomatoes, Metacritic), presupuesto, taquilla, curiosidades, sinopsis en español | Nada |
| **TMDB** (opcional) | Series con temporadas y episodios, tráilers, fondos HD, notas y reseñas de la comunidad, **en qué plataforma está en tu país** | Clave gratuita (Ajustes → Catálogo) |
| **Internet Archive** | Miles de películas de dominio público para **ver y descargar legalmente** (Cinemateca libre) | Nada |
| **TVMaze** | Series con temporadas, capítulos, imágenes y sinopsis | Nada |
| **Tu Jellyfin** | Tus películas y series **completas** dentro de la app (con audio múltiple y capítulos) | Dirección del servidor + clave de API (Ajustes) |
| **Tus fuentes** | Tus archivos (disco, NAS) o URLs directas `.mp4/.webm/.m3u8` (Jellyfin, Plex, etc.) con subtítulos `.srt/.vtt` | Nada |

Las plataformas (Netflix, Disney+, Max, Prime…) se marcan en Ajustes sin poner contraseñas: Pato las resalta en cada ficha y abre la búsqueda directa en esa plataforma. La app funciona igual sin ninguna.

## Salas pre-generadas

`public/seed/` contiene las salas ya calculadas desde Wikidata para que abran al instante sin clave. Para regenerarlas:

```
node scripts/seed.mjs            # todas (las que falten)
FORCE=1 node scripts/seed.mjs decade   # rehacer una categoría
```

## Atajos

- **Salas 3D:** arrastrar = mirar/caminar · rueda o ↑↓ = caminar · ←→ = girar · clic en una cinta = sacarla.
- **Reproductor:** espacio/K pausa · J/L ±10 s · ←→ ±5 s · F pantalla completa · T modo TV · C subtítulos · M silencio.

## Datos

Todo (pendientes, notas, reseñas, progreso, listas, retos) se guarda en el dispositivo. Ajustes → *Exportar copia* para pasarlo a otro.

Créditos de datos: Wikidata (CC0), Wikipedia (CC BY-SA), TMDB (este producto usa la API de TMDB pero no está avalado ni certificado por TMDB), Internet Archive.

## Reproductor

Estilo Netflix: tiempo restante, capítulos en un panel lateral, **siguiente capítulo** automático, doble toque a los lados para ±10 s, pantalla completa en horizontal en el móvil, subtítulos .srt/.vtt, varias pistas de audio (si el archivo las tiene) y **modo TV retro**. Si una obra no tiene copia libre ni está en tu Jellyfin, muestra el tráiler (si existe) y las opciones para verla.

Nota: si publicas la app en internet con https, tu Jellyfin debe ser accesible también por https (el navegador bloquea vídeo http desde una página https).

## Salas de Fiestas y Creencias
- **Fiestas**: Navidad, Halloween, San Valentín, Año Nuevo, Pascua, Acción de Gracias, Día de Muertos, Janucá y San Patricio. Cada sala trae películas, especiales de TV y los capítulos de series de esa fiesta (al tocar un capítulo se abre su serie en ese capítulo). Tienen decoración propia: árbol y guirnaldas, calabazas, corazones, papel picado…
- **Creencias**: cristianas, la vida de Jesús, historias de la Biblia, católicas, ángeles y milagros, judías, budistas, islámicas, hindúes y fe y espiritualidad.
- Se generan con `npm run seed:themes` (o `node scripts/seed-themes.mjs holiday navidad` para una sola). Leen las categorías de Wikipedia a través del servicio de consultas de Wikidata, así que no chocan con los límites de la API de Wikipedia.

## Llevar a casa (ver sin internet)
- En la ficha o en el reproductor, **Llevar a casa** guarda la película o el capítulo en el dispositivo junto con su ficha. Se ve en **Mi club → En casa** aunque no haya conexión.
- Se puede llevar: copias libres del Internet Archive, tus propios enlaces y lo de tu Jellyfin (se baja como MP4). Lo de Netflix y demás plataformas no, porque eso solo lo permiten sus apps.
- La app entera queda guardada al instalarla, así que abre sin internet; explorar el catálogo y las portadas nuevas sí necesita conexión.

## Compartir
- **Con alguien que tiene Windows**: `npm run package` crea `compartir/Pato Cinema.zip`. Se descomprime y se abre con «Abrir Pato Cinema.vbs»; no hay que instalar nada (usa un mini servidor de PowerShell que trae Windows).
- **Para cualquier dispositivo (celulares, tablets, Mac)**: hay que publicarla en internet. La carpeta `dist/` es una web estática: sirve Netlify (arrastrar la carpeta en app.netlify.com/drop), GitHub Pages, Vercel o Cloudflare Pages. Con el enlace, cada persona la instala desde su navegador («Añadir a pantalla de inicio» / «Instalar app»), y en Ajustes → Instalar y compartir aparece el botón para compartir el enlace.
- **En tu celular, en casa**: con la app de escritorio abierta (`node scripts/server.mjs`), Ajustes → Instalar y compartir muestra un QR con la dirección del PC en tu Wi-Fi. Si Windows pregunta por el firewall, permite redes privadas.
- El icono de la app es redondeado (escritorio, Android, favicon); en iPhone se usa la versión cuadrada porque iOS redondea solo. El zip trae «Crear icono en el escritorio.vbs».
- Cada persona tiene sus propios alquileres, notas y descargas (se guardan en su dispositivo); no hace falta cuenta.

## Salas por estado de ánimo, duración y sagas
- **Estados de ánimo**: reír, emocionarme, adrenalina, miedo, tensión, pensar, soñar, relajarme, romántico y nostalgia. Cada una mezcla películas de los géneros afines y series de TVMaze (`node scripts/seed-extra.mjs mood`).
- **Duración y sagas**: películas cortas, de duración clásica, largas y épicas (duración de Wikidata), miniseries, series cortas y largas por número de temporadas, capítulos cortos o largos (TVMaze), y trilogías, sagas y sagas largas en orden (`node scripts/seed-extra.mjs format`).
- Las estanterías siempre están llenas y sin títulos repetidos: los grupos pequeños se juntan en estanterías exactas de 40 cintas y las portadas que fallan se cambian por otras de reserva. Las fiestas con pocos títulos se completan con cine afín (`node scripts/enrich-small.mjs`).

## Pato TV
- 25 canales (18 de cine y 7 de series: comedia, detectives, Oeste, ciencia ficción, aventuras, drama e infantiles) que emiten «en vivo» películas y series completas de dominio público: al entrar ves lo que se está emitiendo en ese minuto, como en la tele de verdad. Se cambia de canal con estática, con la guía o con el teclado (flechas, números, M para silenciar, F para pantalla completa).
- La programación se genera con `node scripts/seed-tv.mjs`.

## Subtítulos en español
- Si la copia libre trae subtítulos en español, se activan solos. Si solo los trae en inglés, aparece «Español (traducción automática)»: Chrome los traduce en el propio equipo, sin enviar nada.
- Los subtítulos del Internet Archive se leen a través del servidor local (`/sub`), porque su web no permite leerlos directamente; en la versión publicada en internet solo se cargan los que el Archive deja leer.
- Solo se usan colecciones curadas de dominio público; se descartan las copias ripeadas (DVD, Blu-ray, YouTube).

## Series completas
- Si la serie es antigua y de dominio público (por ejemplo, *The Beverly Hillbillies*, *Bonanza* o algunos capítulos de *The Dick Van Dyke Show*), el reproductor busca el capítulo completo en el Internet Archive.
- Para el resto de series: enlaces para verlas gratis y legal (JustWatch, Tubi, Plex) o desde tus propios vídeos (archivos, enlaces o un servidor Jellyfin, opcional).

## Entrar con Google (sincronizar entre dispositivos)
En **Ajustes → Tu cuenta** se entra con Google y todo (alquileres, vistas, notas, listas, progreso) se guarda en la carpeta privada de la app en tu Google Drive. Para activarlo hace falta un «ID de cliente OAuth» de Google:
1. En console.cloud.google.com crea un proyecto, activa la **Google Drive API** y configura la pantalla de consentimiento (tipo externo, con tu correo como usuario de prueba o publicada).
2. Credenciales → Crear credenciales → ID de cliente OAuth → Aplicación web. En «Orígenes de JavaScript autorizados» pon la dirección donde está publicada la app (por ejemplo `https://TU_USUARIO.github.io`).
3. Copia el ID y guárdalo en GitHub: Settings → Secrets and variables → Actions → New repository secret, con el nombre `VITE_GOOGLE_CLIENT_ID`. La próxima publicación ya trae el botón «Entrar con Google».

## Publicar en GitHub Pages
1. Abre GitHub Desktop → File → Add local repository → elige esta carpeta → **Publish repository** (desmarca «Keep this code private»: GitHub Pages gratis necesita que sea público).
2. En github.com, en el repositorio: Settings → Pages → Source: **GitHub Actions**.
3. Cada vez que subas cambios (Push origin), se publica sola en `https://TU_USUARIO.github.io/NOMBRE_DEL_REPO/`. Ese es el enlace para compartir e instalar en celulares, tablets y PC.
