import { Suspense } from "react"
import { useQuery } from "@blitzjs/rpc"
import { useParam } from "@blitzjs/next"
import getProjectMembers from "src/projectmembers/queries/getProjectMembers"
import { MultiSelectProvider } from "src/core/components/fields/MultiSelectContext"
import Table from "src/core/components/Table"
import { ProjectMemberWithUsersAndRoles } from "src/core/types"
import { AddRoleModal } from "./AddRoleModal"
import { roleTeamTableColumns } from "../tables/columns/RoleTeamTableColumns"
import { processRoleTeamAssign } from "../tables/processing/processRoleTeamAssign"

const useProjectMembers = (projectId: number, isTeam: boolean) =>
  useQuery(getProjectMembers, {
    where: {
      projectId: projectId,
      name: isTeam ? { not: null } : null,
      deleted: false,
    },
    // only the user fields shown here are sent to the browser
    include: {
      users: { select: { id: true, username: true, firstName: true, lastName: true } },
      roles: true,
    },
    orderBy: { id: "asc" },
  }) as unknown as [{ projectMembers: ProjectMemberWithUsersAndRoles[] }, { refetch: () => void }]

const TeamsTab = () => {
  const projectId = useParam("projectId", "number")
  const [{ projectMembers: teams }] = useProjectMembers(projectId!, true)
  const [{ projectMembers: contributors }, { refetch }] = useProjectMembers(projectId!, false)

  return (
    <main className="flex flex-col mx-auto w-full">
      <MultiSelectProvider>
        <Suspense fallback={<div>Loading...</div>}>
          <div className="rounded-b-box rounded-tr-box bg-base-300 p-4">
            <p className="text-lg">
              Roles you add or remove here change each current member of the team. Tasks are not
              changed, and people who join later do not get the roles.
            </p>
            <Table
              columns={roleTeamTableColumns}
              data={processRoleTeamAssign(teams, contributors)}
              addPagination={true}
              initialPageSize={20}
            />
            <div className="modal-action flex justify-end mt-4">
              <AddRoleModal projectId={projectId} rows={teams} refetch={refetch} type={"team"} />
            </div>
          </div>
        </Suspense>
      </MultiSelectProvider>
    </main>
  )
}

export default TeamsTab
