import { QueryShape, Relations } from "./limitQuery"

// The relations each browser query may follow. Add one only if the page needs it, and never one
// that leads out of what the caller may see: nothing may follow on from a user account.

const users: Relations = { users: {} }
const commentsWithReaders: Relations = {
  commentReadStatus: { projectMember: users },
  author: users,
}

export const queryShapes = {
  columns: {
    model: "KanbanBoard",
    relations: { project: {}, tasks: { taskLogs: { comments: commentsWithReaders } } },
  },
  comments: { model: "Comment", relations: {} },
  contributors: { model: "ProjectMember", relations: {} },
  forms: { model: "Form", relations: { user: {}, folder: {} } },
  invites: { model: "Invitation", relations: { project: {} } },
  milestones: {
    model: "Milestone",
    relations: { project: {}, task: { assignedMembers: {}, taskLogs: {} } },
  },
  notifications: { model: "Notification", relations: { project: {}, recipients: {} } },
  projectManagers: { model: "ProjectPrivilege", relations: { user: {} } },
  projectMembers: { model: "ProjectMember", relations: { project: {}, users: {}, roles: {} } },
  projectPrivilege: { model: "ProjectPrivilege", relations: {} },
  projects: { model: "Project", relations: { projectMembers: users, ProjectPrivilege: {} } },
  // getRoles also limits the members it returns to the caller's projects
  roles: { model: "Role", relations: { user: {}, projectMembers: users } },
  taskLog: { model: "TaskLog", relations: {} },
  taskLogs: {
    model: "TaskLog",
    relations: {
      task: { project: {}, formVersion: {} },
      assignedTo: users,
      completedBy: users,
      comments: commentsWithReaders,
    },
  },
  tasks: {
    model: "Task",
    relations: {
      project: {},
      container: {},
      milestone: {},
      formVersion: {},
      roles: {},
      assignedMembers: {
        users: {},
        taskLogAssignedTo: { assignedTo: users, completedBy: users },
      },
      taskLogs: { assignedTo: users, comments: commentsWithReaders },
    },
  },
  // getTags applies one filter to all three
  tagTasks: { model: "Task", relations: {} },
  tagMilestones: { model: "Milestone", relations: {} },
  tagMembers: { model: "ProjectMember", relations: {} },
} satisfies Record<string, QueryShape>
