import { ComponentProps } from "react"
import Link from "next/link"

// A name that opens its page, styled like the buttons on the task lists
export const NameButton = ({
  name,
  href,
}: {
  name: string
  href: ComponentProps<typeof Link>["href"]
}) => (
  <Link className="btn btn-primary w-64" href={href} title={name}>
    {name.length > 20 ? `${name.slice(0, 20)}...` : name}
  </Link>
)
