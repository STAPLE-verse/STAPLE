import { Tab } from "@headlessui/react"
import { Routes } from "@blitzjs/next"
import TaskBoard from "src/tasks/components/TaskBoard"
import Link from "next/link"
import { MemberPrivileges } from "@prisma/client"
import { ProjectTasksList } from "src/tasks/components/ProjectTasksList"
import { BulkEditTasks } from "src/tasks/components/BulkEditTasks"
import createColumnMutation from "src/tasks/mutations/createColumn"
import { Suspense, useMemo, useState } from "react"
import moment from "moment"
import AddContainer from "src/tasks/components/AddContainer"
import { CopyTaskSetButton } from "src/tasks/components/CopyTaskSetButton"
import { useMutation, useQuery } from "@blitzjs/rpc"
import { InformationCircleIcon } from "@heroicons/react/24/outline"
import { Tooltip } from "react-tooltip"
import classNames from "classnames"
import { useHideDoneTasks } from "../hooks/useHideDoneTasks"
import { FilterToggle, OnlyMyTasksToggle, ShowDoneTasksToggle } from "./ShowDoneTasksToggle"
import { useCurrentUser } from "src/users/hooks/useCurrentUser"
import { useRememberedSwitch } from "../hooks/useRememberedSwitch"
import getMyAssignedTaskIds from "../queries/getMyAssignedTaskIds"
import { isTaskInView, projectTaskWhere } from "../utils/projectTaskView"

export const ProjectTasksTabs = ({ projectPrivilege, projectId }) => {
  const [selectedIndex, setSelectedIndex] = useState<number>(0)
  const [showAddColumnModal, setShowAddColumnModal] = useState(false)
  const [createColumn] = useMutation(createColumnMutation)
  // One set of switches for both the board and the table
  const { hideDone, setHideDone, doneTaskIds } = useHideDoneTasks()
  const [overdueOnly, setOverdueOnly] = useState(false)
  const isManager = projectPrivilege === MemberPrivileges.PROJECT_MANAGER
  const currentUser = useCurrentUser()
  const [onlyMineChosen, setOnlyMine] = useRememberedSwitch(
    `myTasks-${currentUser!.id}-${projectId}`
  )
  // Everyone else only ever sees their own tasks
  const onlyMine = !isManager || onlyMineChosen
  const [myTaskIds] = useQuery(getMyAssignedTaskIds, { projectId: projectId! })
  const view = useMemo(
    () => ({
      onlyMine,
      hideDone,
      userId: currentUser!.id,
      myDoneTaskIds: doneTaskIds,
      overdueBefore: overdueOnly ? moment().startOf("day").toDate() : undefined,
    }),
    [onlyMine, hideDone, currentUser, doneTaskIds, overdueOnly]
  )
  const viewWhere = useMemo(() => projectTaskWhere(view), [view])
  const defaultAddColumn = async (name: string) => {
    await createColumn({ projectId: projectId!, name })
  }
  const [taskBoardAddColumn, setTaskBoardAddColumn] = useState<(name: string) => void>(
    () => defaultAddColumn
  )

  const toolbar = (
    <>
      {isManager && <OnlyMyTasksToggle onlyMine={onlyMine} onChange={setOnlyMine} />}
      <FilterToggle
        label="Overdue"
        tooltip={
          onlyMine
            ? "Show only tasks past their due date that you have not finished"
            : "Show only tasks past their due date that have not been marked complete"
        }
        checked={overdueOnly}
        onChange={setOverdueOnly}
      />
      <ShowDoneTasksToggle
        hideDone={hideDone}
        onChange={setHideDone}
        tooltip={
          onlyMine
            ? "Include tasks where you have finished your part"
            : "Include tasks that have been marked complete"
        }
      />
    </>
  )

  const handleAddColumn = async (name: string) => {
    taskBoardAddColumn(name)
    setShowAddColumnModal(false)
  }
  //https://daisyui.com/components/tab/?lang=en
  return (
    <>
      <h1 className="flex justify-center items-center text-3xl">
        Project Tasks
        <InformationCircleIcon
          className="h-6 w-6 ml-2 text-info stroke-2"
          data-tooltip-id="project-tasks"
        />
        <Tooltip
          id="project-tasks"
          content={
            projectPrivilege === MemberPrivileges.PROJECT_MANAGER
              ? "This page shows all the project tasks in a table layout or kanban board layout. In the board layout, you can move tasks, add new columns, and mark tasks as done by moving them to the 'Done' column. Tasks that are done appear in green, and the table layout shows percent completion."
              : "This page shows all the project tasks assigned to you in a table format, with percent complete based on the number of sub-assignments you've been given."
          }
          className="z-[1099] ourtooltips"
        />
      </h1>

      {projectPrivilege !== MemberPrivileges.CONTRIBUTOR && (
        <Tab.Group
          selectedIndex={selectedIndex}
          onChange={(index) => setSelectedIndex(index)}
          defaultIndex={0}
        >
          {projectPrivilege === MemberPrivileges.PROJECT_MANAGER && (
            <div className="flex">
              <Tab.List className="tabs tabs-lifted tabs-lg flex flex-row justify-start space-x-2 bg-base-100">
                {/* Tablink for board view */}

                <Tab
                  className={({ selected }) =>
                    classNames(
                      "tab tab-lifted border",
                      selected
                        ? "tab-active !bg-base-300 [--tab-bg:var(--fallback-b3,oklch(var(--b3)))]"
                        : "!bg-base-100 hover:text-gray-500"
                    )
                  }
                >
                  Board
                </Tab>
                {/* TabLink for table view */}
                <Tab
                  className={({ selected }) =>
                    classNames(
                      "tab tab-lifted border",
                      selected
                        ? "tab-active !bg-base-300 [--tab-bg:var(--fallback-b3,oklch(var(--b3)))]"
                        : "!bg-base-100 hover:text-gray-500"
                    )
                  }
                >
                  Table
                </Tab>
                <Tab
                  className={({ selected }) =>
                    classNames(
                      "tab tab-lifted border",
                      selected
                        ? "tab-active !bg-base-300 [--tab-bg:var(--fallback-b3,oklch(var(--b3)))]"
                        : "!bg-base-100 hover:text-gray-500"
                    )
                  }
                >
                  Bulk Edit
                </Tab>
              </Tab.List>
              <div className="flex flex-wrap justify-end items-center gap-3 py-2 ml-auto">
                <Link
                  className="btn btn-primary"
                  href={Routes.NewTaskPage({ projectId: projectId! })}
                >
                  Create New Task
                </Link>
                <CopyTaskSetButton projectId={projectId!} />
                {selectedIndex === 0 && (
                  <>
                    <button className="btn btn-info" onClick={() => setShowAddColumnModal(true)}>
                      Add New Column
                    </button>
                    <AddContainer
                      projectId={projectId}
                      show={showAddColumnModal}
                      onClose={() => setShowAddColumnModal(false)}
                      onSubmitName={handleAddColumn}
                    />
                  </>
                )}
              </div>
            </div>
          )}

          <Tab.Panels>
            {/* Tabpanel for kanban board */}
            {projectPrivilege === MemberPrivileges.PROJECT_MANAGER && (
              <Tab.Panel unmount={false}>
                <TaskBoard
                  toolbar={toolbar}
                  isVisible={(task) => isTaskInView(task, view, myTaskIds)}
                  onAddColumn={(fn) => setTaskBoardAddColumn(() => fn)}
                />
              </Tab.Panel>
            )}
            {/* Tabpanel for table view */}
            <Tab.Panel unmount={false}>
              <ProjectTasksList
                viewWhere={viewWhere}
                toolbar={toolbar}
                removesWhenDone={onlyMine && (hideDone || overdueOnly)}
              />
            </Tab.Panel>
            {/* Tabpanel for changing several tasks at once */}
            {projectPrivilege === MemberPrivileges.PROJECT_MANAGER && (
              <Tab.Panel>
                <Suspense fallback={<div>Loading...</div>}>
                  <BulkEditTasks projectId={projectId} />
                </Suspense>
              </Tab.Panel>
            )}
          </Tab.Panels>
        </Tab.Group>
      )}
      {projectPrivilege === MemberPrivileges.CONTRIBUTOR && (
        <div className="mt-4">
          <ProjectTasksList
            viewWhere={viewWhere}
            toolbar={toolbar}
            removesWhenDone={onlyMine && (hideDone || overdueOnly)}
          />
        </div>
      )}
    </>
  )
}
