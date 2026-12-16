import { Suspense } from "react"
import { useParam } from "@blitzjs/next"
import Layout from "src/core/layouts/Layout"
import ProjectDashboard from "src/projects/components/ProjectDashboard"
import { MemberPrivileges } from "db"
import { useMemberPrivileges } from "src/projectprivileges/components/MemberPrivilegesContext"
import AnnouncementModal from "src/projects/components/AnnouncementModal"
import LeaveProject from "src/contributors/components/LeaveProject"
import { useCurrentUser } from "src/users/hooks/useCurrentUser"
import { useProjectWidgets } from "src/projects/hooks/useProjectWidgets"

const ShowProjectContent = () => {
  const { privilege } = useMemberPrivileges()
  const projectId = useParam("projectId", "number")
  const currentUser = useCurrentUser()

  const { widgets, setWidgets, refreshWidgets } = useProjectWidgets({
    userId: currentUser!.id,
    projectId: projectId!,
    privilege: privilege!,
  })

  return (
    <main className="flex flex-col mx-auto w-full">
      {privilege == MemberPrivileges.PROJECT_MANAGER && (
        <AnnouncementModal projectId={projectId!} refreshWidgets={refreshWidgets} />
      )}
      <ProjectDashboard widgets={widgets} setWidgets={setWidgets} />
      <div className="flex justify-end mt-8">
        <LeaveProject projectId={projectId!} />
      </div>
    </main>
  )
}

export const ShowProjectPage = () => {
  return (
    // @ts-expect-error children are clearly passed below
    <Layout title="Project Page">
      <Suspense fallback={<div>Loading...</div>}>
        <ShowProjectContent />
      </Suspense>
    </Layout>
  )
}

ShowProjectPage.authenticate = true

export default ShowProjectPage
