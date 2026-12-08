"use server"

import { revalidatePath } from "next/cache"
import { notFound, redirect } from "next/navigation"
import { closeCompetition } from "@workspace/db/organizer"
import { requireTrainer } from "@/lib/session"

export async function finishCompetition(form: FormData) {
  const trainer = await requireTrainer("/admin")
  if (form.get("confirmed") !== "yes" || !(await closeCompetition(trainer.id)))
    notFound()
  revalidatePath("/", "layout")
  redirect("/admin")
}
