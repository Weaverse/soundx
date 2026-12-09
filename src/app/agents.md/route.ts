import { agentsMdResponse } from "@/lib/storefront/agents-md";

export function GET(request: Request) {
  return agentsMdResponse(request);
}
