import {
  type WeaverseNextRequestInfo,
  useWeaverse,
} from "@weaverse/hydrogen/next";
import type { ReactNode, Ref } from "react";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { isStudioCanvasPath } from "./studio-params";

type MainProps = WeaverseElementProps & {
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
};

export default function Main({ children, className, ref, ...rest }: MainProps) {
  let runtime = useWeaverse();
  let request = (
    runtime as typeof runtime & { requestInfo?: WeaverseNextRequestInfo }
  )?.requestInfo;
  let respectsEmptyChildren =
    runtime?.dataContext?.product ||
    runtime?.dataContext?.blog ||
    runtime?.dataContext?.article ||
    (request?.pageType === "CUSTOM" && isStudioCanvasPath(request.pathname));
  let id = rest["data-wv-id"];
  let links =
    respectsEmptyChildren && id
      ? runtime.itemInstances.get(id)?.getSnapShot().children
      : undefined;
  let cleared = Array.isArray(links) && links.length === 0;

  return (
    <div {...elementAttributes(rest)} className={className} ref={ref}>
      {cleared ? null : children}
    </div>
  );
}

export { schema } from "./main-schema";
