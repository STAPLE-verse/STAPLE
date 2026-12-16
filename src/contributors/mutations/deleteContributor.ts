import { resolver } from "@blitzjs/rpc"
import { DeleteContributorSchema } from "../schemas"
import { removeContributor } from "../utils/removeContributor"
import { requireManagerOf } from "src/projectprivileges/utils/requireAccess"

export default resolver.pipe(
  resolver.zod(DeleteContributorSchema),
  resolver.authorize(),
  async ({ id }, ctx) => {
    await requireManagerOf(ctx, "projectMember", [id])
    return removeContributor(id, ctx)
  }
)
