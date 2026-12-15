import { useId } from "react"
import TooltipWrapper from "src/core/components/TooltipWrapper"

export const FilterToggle = ({
  label,
  tooltip,
  checked,
  onChange,
}: {
  label: string
  tooltip: string
  checked: boolean
  onChange: (checked: boolean) => void
}) => {
  const tooltipId = useId()

  return (
    <>
      <label className="label cursor-pointer justify-end gap-2" data-tooltip-id={tooltipId}>
        <span className="label-text text-base">{label}</span>
        <input
          type="checkbox"
          className="toggle toggle-primary"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
      </label>
      <TooltipWrapper id={tooltipId} content={tooltip} className="z-[1099] ourtooltips" />
    </>
  )
}

export const ShowDoneTasksToggle = ({
  hideDone,
  tooltip,
  onChange,
}: {
  hideDone: boolean
  tooltip: string
  onChange: (hideDone: boolean) => void
}) => (
  <FilterToggle
    label="Done"
    tooltip={`${tooltip}. Changes this page only; your profile sets the app default.`}
    checked={!hideDone}
    onChange={(showDone) => onChange(!showDone)}
  />
)

export const OnlyMyTasksToggle = ({
  onlyMine,
  onChange,
}: {
  onlyMine: boolean
  onChange: (onlyMine: boolean) => void
}) => (
  <FilterToggle
    label="Only my tasks"
    tooltip="Show only the tasks assigned to you"
    checked={onlyMine}
    onChange={onChange}
  />
)
