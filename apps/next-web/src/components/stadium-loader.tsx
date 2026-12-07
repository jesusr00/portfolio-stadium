"use client"

export function StadiumLoader({
  progress,
  status,
  onSkip,
  finished = false,
  retry = false,
}: {
  progress: number
  status: string
  onSkip?: () => void
  finished?: boolean
  retry?: boolean
}) {
  return (
    <div
      className="stadium-loader"
      data-finished={finished || undefined}
      aria-hidden={finished || undefined}
      inert={finished}
    >
      <div className="loader-board">
        <div className="loader-heading">
          <h2 id="stadium-loading-title">Cargando el estadio</h2>
          <span className="loader-percent" aria-hidden="true">
            {progress}
            <small>%</small>
          </span>
        </div>
        <div className="loader-course" aria-hidden="true">
          {["pikachu", "charizard", "gengar"].map((pokemon) => (
            <div className="loader-runner" data-pokemon={pokemon} key={pokemon}>
              <i />
            </div>
          ))}
          <div className="loader-finish" />
        </div>
        <progress
          className="loader-meter"
          aria-label="Recursos preparados"
          max={100}
          value={progress}
        />
        <div className="loader-status" role="status">
          {status}
        </div>
        {retry && (
          <button
            type="button"
            className="secondary loader-skip"
            onClick={() => window.location.reload()}
          >
            Reintentar carga
          </button>
        )}
        {onSkip && (
          <button
            className="secondary loader-skip"
            type="button"
            onClick={onSkip}
          >
            Continuar sin esperar
          </button>
        )}
      </div>
    </div>
  )
}
