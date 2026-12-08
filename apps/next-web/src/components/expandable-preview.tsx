"use client"

import Image from "next/image"
import { useRef, useState } from "react"
import { Icon } from "./icon"

export function ExpandablePreview({
  src,
  label,
  className,
  width,
  height,
  onError,
}: {
  src: string
  label: string
  className: string
  width: number
  height: number
  onError?: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <button
        className={`preview-trigger ${className}`}
        type="button"
        aria-label={`Ampliar: ${label}`}
        aria-haspopup="dialog"
        onClick={() => {
          setExpanded(true)
          dialog.current?.showModal()
        }}
      >
        <Image
          unoptimized
          src={src}
          alt=""
          width={width}
          height={height}
          onError={onError}
        />
        <span className="preview-expand">
          <Icon name="expand" />
        </span>
      </button>
      <dialog
        className="preview-dialog"
        aria-label={label}
        ref={dialog}
        onClose={() => setExpanded(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
      >
        <div className="preview-heading">
          <strong>{label}</strong>
          <button
            type="button"
            className="dismiss"
            aria-label="Cerrar vista previa"
            onClick={() => dialog.current?.close()}
          >
            <Icon name="close" />
          </button>
        </div>
        {expanded && (
          <Image
            unoptimized
            src={src}
            alt={label}
            width={width}
            height={height}
          />
        )}
      </dialog>
    </>
  )
}
