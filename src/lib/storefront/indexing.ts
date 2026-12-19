import { isStudioParam } from "@/lib/weaverse/studio-params";

export function isDeploymentPreview() {
  return process.env.VERCEL_ENV === "preview";
}

export function isStudioRequest(params: URLSearchParams) {
  for (let [name, value] of params) {
    let key = name.toLowerCase();
    if (key === "isdesignmode" || key === "ispreviewmode") {
      if (value === "true") return true;
    } else if (key === "__revisionid" || (value && isStudioParam(name))) {
      return true;
    }
  }
  return false;
}
