// For a query's `include`: only this person's own read marks. Without the filter, a comment that
// anyone on the task hasn't read gets counted as unread for whoever is looking.
export const myReadStatus = (userId: number | undefined) => ({
  where: { projectMember: { name: null, users: { some: { id: userId } } } },
})
