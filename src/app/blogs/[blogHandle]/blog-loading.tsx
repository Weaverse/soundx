import { LoadingStatus } from "./loading-status";
import "@/sections/main-blog/main-blog.css";

function CardPlaceholder({ kind }: { kind: "secondary" | "list" }) {
  return (
    <div className="soundx-blog-post" data-kind={kind}>
      <div className="soundx-blog-card">
        <div className="soundx-blog-media" />
        <div className="soundx-blog-copy">
          <div className="h-6 w-4/5 rounded-sm bg-border-subtle" />
          <div className="h-3 w-1/2 rounded-sm bg-border-subtle" />
        </div>
      </div>
    </div>
  );
}

export function BlogLoading() {
  return (
    <div className="soundx-blog bg-surface-subtle">
      <LoadingStatus label="mainBlog.initialLoading" />
      <div className="soundx-blog-inner" aria-hidden="true">
        <div className="mb-10">
          <div className="mb-6 flex h-[1lh] items-center gap-2 text-ui-base">
            <div className="h-3 w-10 rounded-sm bg-border-subtle" />
            <div className="h-3 w-16 rounded-sm bg-border-subtle" />
          </div>
          <div className="flex h-[1lh] items-center text-heading-h4 min-[1024px]:text-heading-h3">
            <div className="h-[0.75em] w-40 rounded-sm bg-border-subtle" />
          </div>
        </div>
        <div className="soundx-blog-featured">
          <div className="soundx-blog-media flex flex-col justify-end gap-4 p-8">
            <div className="h-6 w-4/5 max-w-90 rounded-sm bg-surface-light" />
            <div className="h-3 w-1/2 max-w-60 rounded-sm bg-surface-light" />
          </div>
          <div className="soundx-blog-secondary">
            {[0, 1, 2].map((card) => (
              <CardPlaceholder key={card} kind="secondary" />
            ))}
          </div>
        </div>
        <div className="soundx-blog-list">
          <CardPlaceholder kind="list" />
          <CardPlaceholder kind="list" />
        </div>
      </div>
    </div>
  );
}
