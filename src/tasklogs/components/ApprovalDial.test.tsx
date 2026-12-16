import { render, screen } from "@testing-library/react"
import { describe, expect, test } from "vitest"
import { ApprovalDial } from "./ApprovalDial"

describe("ApprovalDial", () => {
  test("shows each share in the ring and the percent approved in the middle", () => {
    const { container } = render(<ApprovalDial approved={1} notApproved={1} all={4} />)

    expect(screen.getByText("25%")).toBeTruthy()
    expect(screen.getByLabelText("1 approved, 1 not approved, 2 pending")).toBeTruthy()
    expect(container.querySelectorAll("circle")).toHaveLength(3)
  })
})
