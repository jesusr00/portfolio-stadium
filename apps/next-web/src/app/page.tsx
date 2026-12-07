import { standings, isOrganizer, myRatings } from "@workspace/db/league"
import { seenNews } from "@workspace/db/portfolio-news"
import { LeagueStandings } from "@/components/standings"
import { StadiumSpeciesCount } from "@/components/stadium-portfolios"
import Script from "next/script"
import Image from "next/image"
import Link from "next/link"
import { currentTrainer } from "@/lib/session"
import { Icon } from "@/components/icon"

const arenas = [
  {
    href: "/my-portfolio",
    title: "Mi porfolio",
    action: "Inscripción y comentarios",
    element: "electric",
    icon: "bolt",
    pokemon: "Pikachu",
    letter: "V",
  },
  {
    href: "/vote",
    title: "Votación",
    action: "Elige tus tres favoritos",
    element: "fire",
    icon: "flame",
    pokemon: "Charizard",
    letter: "I",
  },
  {
    href: "/feedback",
    title: "Dar feedback",
    action: "Comenta otros porfolios",
    element: "shadow",
    icon: "ghost",
    pokemon: "Gengar",
    letter: "U",
  },
] as const

const questions = [
  [
    "¿Cómo participo?",
    "Entra con tu cuenta de la empresa. Publica el enlace a tu porfolio y, si quieres, una captura que ayude a reconocerlo. Puedes votar aunque todavía no hayas publicado el tuyo.",
  ],
  [
    "¿Cómo voto?",
    "Abre los porfolios en otra pestaña y elige según tu propio criterio. Puedes dar de una a cinco estrellas a un máximo de tres porfolios ajenos. Cada voto cuenta desde que lo guardas.",
  ],
  [
    "¿Qué indica el Pokémon de cada porfolio?",
    "Antes del primer voto, al inscribirte te toca un Pokémon al azar. Después, el líder recibe un Pokémon sorteado entre los más fuertes y la fuerza de tu Pokémon te da una pista de tu puesto en la liga. 😉 Si dos porfolios empatan en estrellas, va primero el que se inscribió antes. La lista se mezcla en cada visita y los totales son privados. Puedes cambiar o retirar tu voto hasta el cierre.",
  ],
  [
    "¿Quién ve mi feedback?",
    "Solo tú y la persona que lo recibe. Puedes comentar cualquier porfolio ajeno y editar tus mensajes hasta que se cierre la competencia.",
  ],
  [
    "¿Qué Pokémon pueden salir en el estadio?",
    "Salen los Pokémon asignados a los porfolios inscritos. Al abrir la Poké Ball, puedes pulsar la URL bajo el Pokémon para visitar el porfolio que le tocó.",
  ],
]

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const trainer = await currentTrainer()
  const [initial, organizer, ratings, seen] = await Promise.all([
    standings(),
    trainer ? isOrganizer(trainer.id) : false,
    trainer ? myRatings(trainer.id) : [],
    trainer ? seenNews(trainer.id) : [],
  ])
  const { error } = await searchParams
  return (
    <>
      {error && (
        <p className="wrap" role="alert">
          No se pudo iniciar sesión. Vuelve a intentarlo.
        </p>
      )}
      <section className="hero" aria-labelledby="hero-title">
        <iframe
          className="stadium-viewer"
          src="/estadio/visor.html"
          title="Encuentros Pokémon en el estadio"
        />
        <div className="wrap hero-wrap">
          <div className="hero-copy">
            <div className="season">
              <i aria-hidden="true" /> LIGA AVANGENIO <span>/</span> TEMPORADA
              01
            </div>
            <h1 id="hero-title">
              PORTFOLIO
              <br />
              <em>STADIUM</em>
            </h1>
            <p>
              Descubre cómo tus compañeros presentan sus proyectos y su CV.
              Comparte tu porfolio, puntúa tus favoritos y deja ideas que les
              ayuden a mejorar.
            </p>
            <div className="hero-actions">
              {trainer && (
                <Link className="primary" href="/my-portfolio">
                  <span className="play" />
                  Mi porfolio
                </Link>
              )}
              <a className="secondary" href="#reglas">
                <Icon name="book" />
                Ver reglamento
              </a>
            </div>
          </div>
        </div>
      </section>
      <div className="scorebar">
        <div className="wrap score-inner">
          <div className="cup">
            <Icon name="trophy" />
            <span>COPA AVANZ</span>
          </div>
          <div>
            <strong>03</strong>
            <span>Favoritos</span>
          </div>
          <div>
            <strong>01</strong>
            <span>Porfolio por persona</span>
          </div>
          <div>
            <strong>05</strong>
            <span>Estrellas por favorito</span>
          </div>
          <div>
            <strong>
              <StadiumSpeciesCount
                initial={
                  new Set(
                    initial.entries
                      .map((entry) => entry.pokemon)
                      .filter(Boolean)
                  ).size
                }
              />
            </strong>
            <span>Pokémon en el estadio</span>
          </div>
          <div>
            <strong>05</strong>
            <span>Generaciones de la liga</span>
          </div>
        </div>
      </div>
      <LeagueStandings
        initial={initial}
        liveEntryLimit={5}
        organizer={organizer}
        viewerId={trainer?.id}
        initialRatings={ratings}
        initialSeenNews={seen}
      />
      <section className="arena-section wrap" aria-labelledby="arena-title">
        <div className="section-head">
          <div>
            <p className="kicker">
              <span /> LIGA INTERNA
            </p>
            <h2 id="arena-title">Arenas de la liga</h2>
          </div>
        </div>
        <div className="arena-grid">
          {arenas.map((a, i) => (
            <Link
              href={a.href}
              prefetch={trainer ? undefined : false}
              key={a.href}
              className={"arena-card " + a.element}
            >
              <span className="card-art">
                <span className="arena-num">ARENA 0{i + 1}</span>
                <span className="element">
                  <Icon name={a.icon} />
                </span>
                <span className="arena-letter" aria-hidden="true">
                  {a.letter}
                </span>
                <Image
                  src={"/estadio/assets/" + a.pokemon.toLowerCase() + ".webp"}
                  alt=""
                  width={512}
                  height={512}
                  unoptimized
                />
                <span className="hatch" />
              </span>
              <span className="card-info">
                <span>
                  <span className="discipline">{a.action}</span>
                  <strong>{a.title}</strong>
                </span>
                <span className="enter">
                  <Icon name="next" />
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>
      <Script src="/estadio/faq.js" strategy="afterInteractive" />
      <section className="rules wrap" id="reglas">
        <div>
          <p className="kicker">
            <span /> GUÍA DE LA LIGA
          </p>
          <h2>Reglamento</h2>
        </div>
        <div className="rule-list">
          {questions.map(([question, answer], index) => (
            <details key={question} open={index === 0}>
              <summary>
                {question}
                <span />
              </summary>
              <div className="rule-answer">
                <p>{answer}</p>
              </div>
            </details>
          ))}
        </div>
      </section>
    </>
  )
}
