export function returnPath(value: unknown) {
  if (value === "/vote" || value === "/votacion") return "/vote"
  if (value === "/feedback" || value === "/puntos") return "/feedback"
  if (value === "/admin") return "/admin"
  return "/my-portfolio"
}

export function accessPath(destination: unknown) {
  return "/sign-in?volver=" + encodeURIComponent(returnPath(destination))
}
