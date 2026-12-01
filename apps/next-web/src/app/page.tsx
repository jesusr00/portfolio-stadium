import { Button } from "@workspace/ui/components/button"

export default function Home() {
  return (
    <main className="mx-auto flex min-h-svh max-w-3xl flex-col items-start justify-center gap-5 px-6 py-12">
      <h1 className="text-4xl font-semibold tracking-tight">
        Portfolio Stadium
      </h1>
      <Button render={<a href="/api/health/db" />} nativeButton={false}>
        Comprobar PostgreSQL
      </Button>
    </main>
  )
}
