import type { Metadata } from "next"
import Script from "next/script"
import { AnimationToggle } from "@/components/motion-preference"
import { PlaybackTooltip } from "@/components/playback-tooltip"
import { StadiumEntrance } from "@/components/stadium-entrance"
import { Brand } from "@/components/brand"
import { Navigation, ScrollToTop } from "@/components/navigation"
import { SignInButton } from "@/components/sign-in-button"
import { currentTrainer } from "@/lib/session"
import { isOrganizer } from "@workspace/db/organizer"
import { login, logout } from "./actions"
import "../../public/estadio/stadium.css"
import "./league.css"
import "./entrance.css"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.AUTH_URL || "https://portfolio-stadium.jesusr00.online"
  ),
  title: {
    default: "Portfolio Stadium · Liga Avangenio",
    template: "%s · Portfolio Stadium",
  },
  description:
    "La liga de porfolios de Avangenio. Inscribe tu proyecto, vota por tus favoritos y comparte feedback.",
  openGraph: {
    type: "website",
    url: "./",
    siteName: "Portfolio Stadium",
    locale: "es_CU",
    images: [
      {
        url: "/portfolio-stadium.jpg",
        type: "image/jpeg",
        width: 1200,
        height: 630,
        alt: "Portfolio Stadium, Liga Avangenio. Una Poké Ball flota sobre el podio iluminado del estadio.",
      },
    ],
  },
  twitter: { card: "summary_large_image" },
  icons: {
    icon: {
      url: "/favicon.svg?v=avangenio",
      type: "image/svg+xml",
      sizes: "any",
    },
  },
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const trainer = await currentTrainer()
  const organizer = trainer ? await isOrganizer(trainer.id) : false
  return (
    <html lang="es" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="stadium-app">
        <Script src="/estadio/motion.js" strategy="beforeInteractive" />
        <ScrollToTop />
        <StadiumEntrance trainerId={trainer?.id} />
        <a className="skip" href="#contenido">
          Saltar al contenido
        </a>
        <header className="topbar">
          <div
            className={`wrap top-inner ${trainer ? "league-nav" : "guest-header"}`}
          >
            <Brand />
            {trainer && <Navigation organizer={organizer} />}
            <div className="header-actions">
              <PlaybackTooltip id="music-help" label="Silenciar música">
                <button
                  id="music-toggle"
                  suppressHydrationWarning
                  className="music-toggle"
                  type="button"
                  aria-label="Música de fondo"
                  aria-pressed="true"
                  aria-describedby="music-help"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="currentColor"
                  >
                    <path d="M9 5.5 20 3v12.5a3.7 3.1 0 1 1-2-2.75V8.1l-7 1.6v8a3.7 3.1 0 1 1-2-2.75z" />
                  </svg>
                </button>
              </PlaybackTooltip>
              <AnimationToggle />
              {trainer ? (
                <form className="account" action={logout}>
                  <span title={trainer.name}>{trainer.name}</span>
                  <button className="sound" type="submit">
                    Salir
                  </button>
                </form>
              ) : (
                <form action={login}>
                  <SignInButton />
                </form>
              )}
            </div>
          </div>
        </header>
        <audio
          id="stadium-music"
          src="/estadio/assets/music/boss-battle-theme.m4a"
          preload="none"
        />
        <Script src="/estadio/music.js" strategy="beforeInteractive" />
        <main id="contenido" tabIndex={-1}>
          {children}
        </main>
        <footer>
          <div className="wrap league-footer">
            <span>Avangenio · Liga interna</span>
            <details>
              <summary>Créditos</summary>
              <p>
                Estadio y hábitats ilustrados con ImageGen. Poké Balls con
                Three.js. Modelos de la afición adaptados de los packs CC0 de
                Quaternius,{" "}
                <a href="https://quaternius.com/packs/ultimatemodularcharacters.html">
                  Ultimate Modular Men
                </a>{" "}
                y{" "}
                <a href="https://quaternius.com/packs/ultimatemodularwomen.html">
                  Ultimate Modular Women
                </a>
                . Tipografías Barlow, Barlow Condensed e IBM Plex Mono.
                Retratos, iconos y animaciones de combate distribuidos por{" "}
                <a href="https://github.com/PokeAPI/sprites">PokéAPI Sprites</a>
                . Personajes de sus respectivos titulares. Música de fondo:{" "}
                <a href="https://opengameart.org/content/boss-battle-theme">
                  Boss Battle Theme, de Cleyton Kauffman (CC0)
                </a>
                . Ambiente de las gradas:{" "}
                <a href="https://freesound.org/people/ckater/sounds/353418/">
                  grabación de estadio de ckater (CC0)
                </a>
                .
              </p>
            </details>
          </div>
        </footer>
      </body>
    </html>
  )
}
