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
    "¿Cómo inscribo mi porfolio?",
    "Inicia sesión y guarda tu enlace en Mi porfolio. Vuelve con la misma cuenta para editarlo.",
  ],
  [
    "¿Cómo voto?",
    "En Votación puedes visitar los proyectos y elegir tres porfolios distintos al tuyo, en orden de preferencia.",
  ],
  [
    "¿Dónde se leen los comentarios?",
    "Los comentarios que te dejen tus compañeros aparecen en Mi porfolio, en la sección Feedback recibido.",
  ],
  [
    "¿Cuándo puedo enviar mi papeleta?",
    "Cuando haya al menos tres porfolios de otras personas. Visítalos antes de elegir cuál va primero, segundo y tercero.",
  ],
  [
    "¿Puedo cambiar mi voto?",
    "Sí. Vuelve a Votación con la misma cuenta, cambia el orden o los porfolios elegidos y guarda tu papeleta.",
  ],
  [
    "¿Qué puedo escribir en el feedback?",
    "Menciona algo concreto que te haya gustado y una mejora que probarías. Quien reciba el comentario verá tu alias junto al mensaje.",
  ],
  [
    "¿Qué Pokémon pueden salir en el estadio?",
    "Hay 50 especies de las generaciones I a VI. Cada ronda las mezcla y muestra las 50 antes de volver a sortearlas.",
  ],
]

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const trainer = await currentTrainer()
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
              Presenta tu porfolio, vota por tus favoritos y comparte ideas con
              quienes los crearon.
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
            <strong>01</strong>
            <span>Papeleta por persona</span>
          </div>
          <div>
            <strong>50</strong>
            <span>Pokémon en el estadio</span>
          </div>
          <div>
            <strong>06</strong>
            <span>Generaciones</span>
          </div>
        </div>
      </div>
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
