import { LoadingStatus } from "../loading-status";
import "@/sections/main-article/main-article.css";

export function ArticleLoading() {
  return (
    <div className="soundx-main-article bg-surface-subtle">
      <LoadingStatus label="article.loading" />
      <div className="soundx-main-article-inner" aria-hidden="true">
        <div className="flex min-h-[524px] flex-col justify-end gap-4 rounded-md bg-border-subtle p-6 min-[1024px]:min-h-[640px] min-[1024px]:p-20">
          <div className="h-3 w-16 rounded-sm bg-surface-light" />
          <div className="h-9 w-4/5 max-w-[720px] rounded-sm bg-surface-light min-[1024px]:h-11" />
          <div className="h-3 w-36 rounded-sm bg-surface-light" />
        </div>
        <div className="mx-auto mt-16 flex max-w-[1024px] flex-col gap-10 pb-6">
          <div className="flex min-h-[105px] items-center rounded-md bg-background px-5 min-[768px]:min-h-[69px] min-[768px]:px-10">
            <div className="h-3 w-1/2 max-w-56 rounded-sm bg-border-subtle" />
          </div>
          <div className="flex flex-col gap-3">
            <div className="h-3 rounded-sm bg-border-subtle" />
            <div className="h-3 w-11/12 rounded-sm bg-border-subtle" />
            <div className="h-3 w-2/3 rounded-sm bg-border-subtle" />
          </div>
        </div>
      </div>
    </div>
  );
}
