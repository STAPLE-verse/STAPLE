type ShowDoneTasksToggleProps = {
  hideDone: boolean
  onChange: (hideDone: boolean) => void
}

export const ShowDoneTasksToggle = ({ hideDone, onChange }: ShowDoneTasksToggleProps) => (
  <label className="label cursor-pointer justify-end gap-2">
    <span className="label-text text-base">Show done tasks</span>
    <input
      type="checkbox"
      className="toggle toggle-primary"
      checked={!hideDone}
      onChange={(event) => onChange(!event.target.checked)}
    />
  </label>
)
