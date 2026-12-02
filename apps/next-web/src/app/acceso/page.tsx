import { redirect } from "next/navigation"
import { ArenaPage } from "@/components/arena-page"
import { currentTrainer, returnPath } from "@/lib/session"
import { login } from "../actions"

export const metadata = { title: "Iniciar sesión" }
export default async function AccessPage({
  searchParams,
}: PageProps<"/acceso">) {
  const query = await searchParams
  const next = returnPath(query.volver)
  if (await currentTrainer()) redirect(next)
  return (
    <ArenaPage
      theme="electric"
      title="Iniciar sesión"
      intro="Elige el nombre con el que competirás en la liga."
    >
      <form className="league-panel editor" action={login}>
        <h2>Tu alias</h2>
        <p>
          El acceso es simulado. Puedes usar cualquier alias. Vuelve con el
          mismo para editar tu porfolio y tu voto.
        </p>
        <input type="hidden" name="volver" value={next} />
        <label htmlFor="alias">Alias de participante</label>
        <input
          id="alias"
          name="alias"
          autoComplete="username"
          required
          maxLength={120}
          placeholder="Ej. Entrenadora Azul"
          aria-invalid={query.error === "alias"}
        />
        {query.error === "alias" && (
          <p role="alert">Escribe un alias de entre 1 y 120 caracteres.</p>
        )}
        <button className="primary" type="submit">
          Entrar en la liga
        </button>
      </form>
    </ArenaPage>
  )
}
