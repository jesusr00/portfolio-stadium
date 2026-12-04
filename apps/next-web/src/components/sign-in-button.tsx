"use client"

import { useFormStatus } from "react-dom"

export function SignInButton() {
  const { pending } = useFormStatus()

  return (
    <div className="sign-in-control">
      <button
        className="primary"
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
      >
        <span aria-hidden={pending}>Iniciar sesión</span>
        <span aria-hidden={!pending}>Iniciando…</span>
      </button>
      <progress
        className="sign-in-spinner"
        aria-label="Inicio de sesión en curso"
        hidden={!pending}
      />
    </div>
  )
}
