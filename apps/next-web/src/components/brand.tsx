import Image from "next/image"
import Link from "next/link"

export function Brand() {
  return (
    <Link className="brand" href="/" aria-label="Portfolio Stadium, inicio">
      <Image
        src="/estadio/assets/icon.svg"
        width={34}
        height={34}
        alt=""
        unoptimized
      />
      <span>
        PORTFOLIO <b>STADIUM</b>
      </span>
    </Link>
  )
}
