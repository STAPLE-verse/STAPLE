import { describe, expect, it } from "vitest"
import { myReadStatus } from "src/comments/utils/myReadStatus"
import { limitQuery } from "./limitQuery"
import { queryShapes } from "./queryShapes"

const names = { id: true, username: true, firstName: true, lastName: true }
const comments = {
  include: {
    commentReadStatus: {
      ...myReadStatus(1),
      include: { projectMember: { include: { users: true } } },
    },
    author: { include: { users: { select: names } } },
  },
}
const mine = { users: { some: { id: 1 } } }

// The larger queries the pages send. A page that starts asking for a new relation fails until it
// is added to queryShapes.
const sent: [keyof typeof queryShapes, object][] = [
  [
    "tasks",
    {
      include: {
        milestone: true,
        container: true,
        formVersion: true,
        roles: true,
        assignedMembers: {
          include: {
            taskLogAssignedTo: {
              where: { taskId: 1 },
              include: {
                completedBy: { include: { users: true } },
                assignedTo: { include: { users: true } },
              },
              orderBy: { createdAt: "desc" },
            },
            users: { select: names },
          },
        },
      },
    },
  ],
  [
    "tasks",
    {
      where: { project: { id: 1 }, AND: [{ assignedMembers: { some: mine } }] },
      include: {
        project: true,
        container: { select: { name: true } },
        formVersion: { select: { schema: true, semantics: true } },
        taskLogs: {
          where: { assignedTo: mine },
          include: {
            assignedTo: { select: { name: true, users: { select: { id: true } } } },
            comments,
          },
        },
      },
      orderBy: { deadline: { sort: "asc", nulls: "last" } },
    },
  ],
  [
    "taskLogs",
    {
      where: { assignedTo: { ...mine, deleted: false }, task: { projectId: 1 } },
      include: {
        task: { include: { project: true, formVersion: true } },
        completedBy: { include: { users: true } },
        assignedTo: { include: { users: true } },
        comments,
      },
    },
  ],
  [
    "columns",
    {
      where: { project: { id: 1 } },
      include: {
        tasks: {
          orderBy: { containerTaskOrder: "asc" },
          include: {
            taskLogs: { include: { comments: { include: { commentReadStatus: true } } } },
          },
        },
      },
    },
  ],
  [
    "milestones",
    {
      include: {
        task: {
          include: {
            assignedMembers: { select: { id: true } },
            taskLogs: { select: { id: true, status: true } },
          },
        },
      },
    },
  ],
  [
    "roles",
    {
      where: { projectMembers: { some: { ...mine, projectId: 1 } } },
      include: {
        projectMembers: { where: { projectId: 1 }, include: { users: { select: names } } },
      },
    },
  ],
  [
    "projects",
    {
      where: { AND: [{ projectMembers: { some: { ...mine, deleted: false } } }] },
      include: { ProjectPrivilege: { where: { userId: 1 }, select: { privilege: true } } },
    },
  ],
  ["projects", { include: { projectMembers: { include: { users: true } } } }],
  ["projectMembers", { include: { users: true, roles: { select: { id: true, name: true } } } }],
  ["forms", { where: { user: { id: 1 }, folderId: null }, include: { user: true } }],
  ["notifications", { where: { recipients: { some: { id: 1 } }, project: { name: "a" } } }],
]

describe("limitQuery", () => {
  it.each(sent)("allows what the pages ask of %s", (shape, input) => {
    expect(() => limitQuery(input, queryShapes[shape])).not.toThrow()
  })

  it.each<[keyof typeof queryShapes, object]>([
    // from a member's account into their other projects
    [
      "tasks",
      { include: { assignedMembers: { include: { users: { include: { projects: 1 } } } } } },
    ],
    ["projectMembers", { include: { users: { select: { projects: true } } } }],
    ["projectMembers", { include: { users: { include: { notifications: true } } } }],
    // from a role or a form into other people's projects
    ["tasks", { include: { roles: { include: { tasks: true } } } }],
    ["forms", { include: { user: { include: { forms: true } } } }],
    ["tasks", { include: { formVersion: { include: { tasks: true } } } }],
    // the same through a filter, a sort or a count
    ["tasks", { where: { OR: [{ createdBy: { users: { some: { id: 1 } } } }] } }],
    ["projectMembers", { where: { users: { some: { projects: { some: {} } } } } }],
    ["tasks", { orderBy: [{ createdBy: { name: "asc" } }] }],
    ["projectMembers", { include: { users: { select: { _count: { select: { projects: 1 } } } } } }],
    // hiding the request in something other than a plain object
    ["tasks", { include: new Map([["createdBy", true]]) }],
  ])("refuses to follow %s out of bounds: %j", (shape, input) => {
    expect(() => limitQuery(input, queryShapes[shape])).toThrow()
  })
})
