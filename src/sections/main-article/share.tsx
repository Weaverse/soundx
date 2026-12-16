import { useTranslation } from "@weaverse/hydrogen/next";
import { useState } from "react";
import { Icon } from "@/components/icon";
import type { ArticleDetail } from "@/lib/storefront/blog";

export function ArticleShare({ article }: { article: ArticleDetail }) {
  let { t } = useTranslation();
  let [message, setMessage] = useState("");
  let { canonical, title, image } = article;
  let url = encodeURIComponent(canonical);
  let pin = new URLSearchParams({ url: canonical, description: title });
  if (image?.url.startsWith("https://")) pin.set("media", image.url);
  let destinations = [
    [
      "facebook",
      `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      t("article.facebook"),
    ],
    [
      "pinterest",
      `https://www.pinterest.com/pin/create/button/?${pin}`,
      t("article.pinterest"),
    ],
    [
      "linkedin",
      `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
      t("article.linkedin"),
    ],
  ] as const;

  async function share() {
    setMessage("");
    try {
      let data = { title, url: canonical };
      if (
        typeof navigator.share === "function" &&
        (typeof navigator.canShare !== "function" || navigator.canShare(data))
      ) {
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(canonical);
      setMessage(t("article.copied"));
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setMessage(t("article.failed"));
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4 min-[768px]:ml-auto min-[1024px]:gap-2">
      {destinations.map(([name, href, label]) => (
        <a
          key={name}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={label}
        >
          <Icon
            name={name}
            fill={name === "facebook" ? "currentColor" : "none"}
            strokeWidth={name === "facebook" ? 0 : 1.5}
          />
        </a>
      ))}
      <button type="button" aria-label={t("article.share")} onClick={share}>
        <Icon name="share" strokeWidth={1.5} />
      </button>
      <output className={message ? "basis-full" : "sr-only"}>{message}</output>
    </div>
  );
}
