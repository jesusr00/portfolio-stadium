# Recursos de Portfolio Stadium

## Dónde se consiguieron los assets del porfolio anterior

El proyecto revisado fue `Main/Desarrollo/My/portfolio`. Las rutas de evidencia de esta tabla son relativas a ese proyecto.

| Recurso usado | Fuente y licencia registrada | Evidencia |
| --- | --- | --- |
| Personajes y animaciones humanoides | Quaternius, CC0. El primer paquete se bajó de un [espejo glTF](https://github.com/J-Ponzo/gltf-universal-animation-library) y el segundo de [itch.io](https://quaternius.itch.io/universal-animation-library-2). | `public/assets/models/CREDITOS.md` |
| Escenario, objetos escaneados e iluminación HDRI | [Poly Haven](https://polyhaven.com/license), CC0. | `public/assets/models/patio/CREDITOS.md`, `public/assets/hdri/CREDITOS.txt` |
| Espadas y sonidos | OpenGameArt. Por ejemplo, [Historical Swords](https://opengameart.org/content/historical-swords-set) admite CC BY 3.0 y OGA BY 3.0. [Heavy Greatsword](https://opengameart.org/content/heavy-greatsword) figura como CC0. | `public/assets/models/CREDITOS.md`, `public/assets/audio/` |
| Partículas y efectos | [Particle Pack de Kenney](https://opengameart.org/content/particle-pack-80-sprites), CC0. | `public/assets/fx/CREDITOS.md` |
| Materiales de piedra, suelo y metal | [ambientCG](https://ambientcg.com/), CC0 según el registro del proyecto. | `public/assets/textures/CREDITOS.md` |

## Modelos descargables para la temática

Estas fichas son referencias para una futura versión 3D. Los tres autores indican CC Attribution, que requiere dar crédito al autor, enlazar la licencia e indicar las modificaciones. El archivo del modelo y los derechos sobre los personajes tienen titulares distintos. Para la publicación de la empresa, hay que resolver también el uso de nombres y diseños de la franquicia. [Condiciones de CC BY](https://creativecommons.org/licenses/by/4.0/deed.es) · [Respuesta oficial de Pokémon](https://support.pokemon.com/hc/es/articles/360000634094).

| Modelo | Autor | Detalle |
| --- | --- | --- |
| [0025 Pikachu 3D](https://sketchfab.com/3d-models/0025-pikachu-3d-a90e7b35382846af92ddb557b5b6d372) | anak3d | Modelado, texturizado y animado en Blender. 26,7 mil triángulos. |
| [Pokeball for Blender](https://sketchfab.com/3d-models/pokeball-for-blender-8613f35e2b734ab48a829c9cc371d8a5) | Kutter | 628 mil triángulos. La demo usa una esfera paramétrica propia mucho más ligera. |
| [Pokemon Ash Ketchum](https://sketchfab.com/3d-models/pokemon-ash-ketchum-9f9d0b1a7be9428bbbfbe9ba10d0f520) | JackTheOhio | 6,6 mil triángulos. |

El mismo proveedor del porfolio anterior, Quaternius, ofrece 50 criaturas originales animadas bajo CC0 en formatos que incluyen glTF. Es una vía para dar identidad propia a la liga al pasarla a producción. [Ultimate Monsters](https://quaternius.com/packs/ultimatemonsters.html).

## Material que utiliza esta demo

- La arena nocturna se generó con la herramienta integrada ImageGen. La imagen optimizada está en `apps/next-web/public/estadio/assets/arena.webp`.
- Las tres Poké Balls se construyen en `scene.js` con geometría, materiales y reflejos procedurales. El renderizador es Three.js 0.160.1 (MIT). [Three.js](https://github.com/mrdoob/three.js/tree/r160).
- Los retratos de Pikachu, Charizard y Gengar son las imágenes 25, 6 y 94 de la carpeta HOME, convertidas a WebP. PokéAPI es la fuente de distribución. Los diseños de Pokémon siguen sujetos a los derechos de sus titulares. [Colección de imágenes](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon/other/home).
- Barlow, Barlow Condensed e IBM Plex Mono se distribuyen localmente bajo SIL Open Font License. Los avisos de las fuentes y del motor están junto a los archivos y se incluyen en el HTML portátil.
- El sonido de los controles se sintetiza en el navegador.

## Encuentros y cabeceras

El estadio sortea cincuenta especies de las generaciones I a VI. Cada encuentro utiliza un GIF local con transparencia y la animación de combate de PokéAPI. Los siete legendarios indicados en el grupo de Escarlata y Púrpura conservan los fotogramas a resolución nativa, con un recorte común para todo el ciclo. Los otros 43 GIF tienen un lienzo de 288 px.

- Blastoise (#9), Arcanine (#59), Gyarados (#130), Lapras (#131), Eevee (#133), Snorlax (#143), Dragonite (#149), Mewtwo (#150). [Let’s Go, Pikachu! / Eevee!](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon/versions/generation-vii/lets-go-pikachu-lets-go-eevee).
- Umbreon (#197), Tyranitar (#248), Blaziken (#257), Gardevoir (#282), Metagross (#376), Garchomp (#445), Lucario (#448), Zoroark (#571), Greninja (#658). [Pokémon Champions](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon/versions/generation-ix/champions).
- Articuno (#144), Zapdos (#145), Moltres (#146), Lugia (#249), Ho-Oh (#250), Kyogre (#382), Rayquaza (#384). [Escarlata / Púrpura](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon/versions/generation-ix/scarlet-violet).

Las demás especies usan las siguientes animaciones.

- Venusaur (#3), Raichu (#26), Ninetales (#38), Psyduck (#54), Alakazam (#65), Machamp (#68), Vaporeon (#134), Mew (#151). [Colección lets-go-pikachu-lets-go-eevee](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon/versions/generation-vii/lets-go-pikachu-lets-go-eevee).
- Ampharos (#181), Espeon (#196), Scizor (#212), Houndoom (#229), Sceptile (#254), Swampert (#260), Absol (#359), Infernape (#392), Luxray (#405), Gallade (#475), Serperior (#497), Chandelure (#609), Aegislash (#681), Sylveon (#700). [Colección champions](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon/versions/generation-ix/champions).
- Suicune (#245), Flygon (#330), Giratina (#487). [Colección scarlet-violet](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon/versions/generation-ix/scarlet-violet).
- Groudon (#383). [Colección legends-za](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon/versions/generation-ix/legends-za).

La apertura reproduce el grito de combate de la especie sorteada. Los 50 sonidos vienen de la colección `latest` de [PokéAPI Cries](https://github.com/PokeAPI/cries/tree/b3a9044bb839b5e3152aaa536c7b463a0fcf0140/cries/pokemon/latest), con los mismos números de la Pokédex indicados arriba. Se guardaron en MP3 para reproducirlos también en el HTML portátil.

Las cabeceras de Pikachu (#25), Charizard (#6) y Gengar (#94) usan los WebP animados de 512 px de [Pokémon Champions](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon/versions/generation-ix/champions) y los GIF de [Let’s Go](https://github.com/PokeAPI/sprites/tree/master/sprites/pokemon/versions/generation-vii/lets-go-pikachu-lets-go-eevee) para los navegadores que necesitan ese formato. La opción de movimiento reducido muestra el retrato de Pokémon HOME.

La central eléctrica, la caldera y la torre en ruinas se ilustraron con ImageGen. Los tres iconos del selector proceden del [catálogo de objetos de PokéAPI](https://github.com/PokeAPI/sprites/tree/master/sprites/items).

## Dirección de la ilustración del estadio

Se usaron como referencia el estadio anterior y una captura de la Poké Ball interactiva. La nueva arena conserva las gradas nocturnas y el pedestal derecho. El encargo pidió una maqueta de videojuego en tres dimensiones con superficies de esmalte azul cobalto, bordes redondeados, bandas marfil, detalles rojos y reflejos de luces de estudio. El pedestal se generó vacío. Su anillo superior sirve de referencia para colocar la bola y su sombra en la página.

El emblema de Portfolio Stadium adapta las tres piezas del [símbolo de Avangenio](https://www.avangenio.com/_next/static/media/logo.0y1shz4922ar_.svg) a una insignia circular roja y blanca.

Las banderas de la grada llevan las tres piezas del símbolo de Avangenio en blanco sobre tela azul.

El relevo de la pantalla de carga usa los tiempos de los modelos originales. Cada ciclo dura 0,417 s en la carrera de Pikachu, 2,542 s en el vuelo de Charizard y 1,792 s en la carrera de Gengar. Pikachu está incluido en el CSS de la pantalla de carga. Los otros dos WebP se descargan al inicio del relevo y el navegador puede reutilizarlos en visitas posteriores. [Modelo de Pikachu de la colección de 06wj](https://06wj.github.io/pokemon/models/025/model.glb).

La música de fondo en bucle es [Boss Battle Theme, de Cleyton Kauffman](https://opengameart.org/content/boss-battle-theme), publicada bajo CC0.

En la portada, Pikachu reutiliza la carrera del relevo. Para su visita por el borde se renderizaron los clips originales `run` y `happy` en un WebP transparente de tres segundos. [Modelo de Pikachu de la colección de 06wj](https://06wj.github.io/pokemon/models/025/model.glb).

## Retratos y animaciones del marcador

Las 200 especies activas tienen un retrato de Pokémon HOME de 512 × 512 píxeles, convertido a WebP sin pérdida. El marcador y el catálogo del escritorio comparten estas imágenes. [Retratos de Pokémon HOME en PokéAPI](https://github.com/PokeAPI/sprites/tree/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/other/home)

Los sprites animados del marcador conservan el ciclo de reposo en un lienzo transparente de 320 × 320 píxeles. El catálogo del escritorio guarda las animaciones originales y los créditos por especie. [Sprites de PokéAPI](https://github.com/PokeAPI/sprites/tree/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/versions)

Los 200 gritos del marcador se sirven como MP3 locales. Las 48 especies compartidas con el estadio usan los archivos de `cries/` y las otras 152 usan `league/`. Los archivos proceden de las colecciones de PokéAPI y Pokémon Showdown. [Gritos de PokéAPI](https://github.com/PokeAPI/cries/tree/b3a9044bb839b5e3152aaa536c7b463a0fcf0140/cries/pokemon/latest) · [Gritos de Pokémon Showdown](https://play.pokemonshowdown.com/audio/cries/)

## Modelos del compañero en Mi porfolio

Los 200 GLB proceden de la carpeta `combate` de «Portfolio Stadium - Liga 250». Cada escena guarda los nombres de los clips de reposo, desplazamiento y ataque que le asigna `catalogo.json`, junto con las dimensiones usadas para encuadrar sus animaciones. Se conservaron los clips completos, la geometría, las texturas y los créditos incorporados. En Mewtwo se retiraron datos de animación sin referencias. Los modelos publicados en `apps/next-web/public/estadio/assets/companions/` ocupan entre 54.792 y 1.864.392 bytes por especie.

Los modelos de 198 especies proceden de los paquetes de Generations. [Kanto](https://modrinth.com/project/generation-1-generations/version/qzYLTuPI) · [Johto](https://modrinth.com/project/generation-2-generations/version/Tg8bajLN) · [Hoenn](https://modrinth.com/project/generation-3-generations/version/mNDLo9Th) · [Sinnoh](https://modrinth.com/project/generation-4-generations/version/WGy0a7Gs) · [Teselia](https://modrinth.com/project/generation-5-generations/version/7JDNbNws).

Bulbasaur y Mewtwo proceden de Pokémon 3D API. El GLB de Mewtwo acredita a Mariokart07 como autor de *Mewtwo (Official)* y registra la licencia CC BY 4.0. Los personajes y sus diseños pertenecen a sus respectivos titulares. [Bulbasaur](https://github.com/Pokemon-3D-api/assets/blob/429de1288cea0d43f5b4f56305d2276e94239d65/models/opt/regular/1.glb) · [Mewtwo](https://github.com/Pokemon-3D-api/assets/blob/429de1288cea0d43f5b4f56305d2276e94239d65/models/opt/regular/150.glb) · [Modelo de Mariokart07](https://sketchfab.com/3d-models/mewtwo-official-d8aebb93c39243b3a62022591202a97a) · [Licencia CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Tipos de los compañeros

El hábitat de cada una de las 200 especies corresponde al tipo primario de su forma habitual. Se cruzó el número de Pokédex de `catalogo.json` de «Portfolio Stadium - Liga 250» con la forma marcada como `is_default` en PokéAPI. Se tomó el tipo del `slot` 1 y su nombre español (idioma 7). Por ejemplo, Flygon usa Tierra y Articuno usa Hielo. La tabla se incluye en la aplicación para resolver el hábitat sin consultar servicios externos. [Formas de Pokémon](https://github.com/PokeAPI/pokeapi/blob/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv/pokemon.csv) · [Tipos por forma](https://github.com/PokeAPI/pokeapi/blob/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv/pokemon_types.csv) · [Identificadores de tipo](https://github.com/PokeAPI/pokeapi/blob/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv/types.csv) · [Nombres en español](https://github.com/PokeAPI/pokeapi/blob/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv/type_names.csv).

La liga agrupa las formas que miden al menos 2 m o pesan al menos 200 kg en el hábitat grande. Es un criterio visual propio de la aplicación. Las medidas proceden de la forma habitual en PokéAPI, que expresa la altura en decímetros y el peso en hectogramos. Con el catálogo de 200 especies, 36 usan el hábitat grande y 164 el de tamaño pequeño o mediano. [Medidas de las formas](https://github.com/PokeAPI/pokeapi/blob/5787c890a4d0650e4c624bf1d17e5e7286b4500c/data/v2/csv/pokemon.csv) · [Unidades en PokéAPI](https://pokeapi.co/docs/v2#pokemon).

Los 36 fondos son ilustraciones originales generadas con ImageGen y se sirven como WebP locales. Cada uno de los 18 tipos tiene un entorno para compañeros pequeños y medianos y otro para los grandes. Ambas variantes de Agua son submarinas. Cada participante precarga únicamente la variante de su compañero actual.
