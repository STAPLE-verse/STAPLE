import { rpcHandler } from "@blitzjs/rpc"
import { api } from "src/blitz-server"
import { protectSecrets } from "src/core/utils/protectSecrets"

export default api(protectSecrets(rpcHandler({ onError: console.log })))
