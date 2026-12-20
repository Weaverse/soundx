"use client";

import {
  useItemInstance,
  useTranslation,
  type WeaverseImage,
} from "@weaverse/hydrogen/next";
import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { ResponsivePicture } from "@/components/responsive-picture";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { resolveHeading } from "@/sections/heading-level";
import { SectionAction } from "@/sections/section-action";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";

import { VIDEO_FULL_WIDTH } from "./blocks";
import { VIDEO_DEFAULTS, VIDEO_POSTERS } from "./schema";
import "./video.css";

const PAGE_GUTTERS =
  "px-page-mobile md:max-[1024px]:px-page-tablet min-[1024px]:px-page-desktop";

const CONTENT_WIDTH_CLASSES = {
  full: "",
  stretch: PAGE_GUTTERS,
  fixed: `max-w-page ${PAGE_GUTTERS}`,
};

const VERTICAL_PADDING_CLASSES = {
  none: "py-0",
  small: "py-4 md:max-[1024px]:py-6 min-[1024px]:py-8",
  medium: "py-8 md:max-[1024px]:py-12 min-[1024px]:py-16",
  large: "py-12 md:max-[1024px]:py-24 min-[1024px]:py-32",
};

const VERTICAL_ALIGNMENT = {
  top: "items-start",
  center: "items-center",
  bottom: "items-end",
};

const HORIZONTAL_ALIGNMENT = {
  left: {
    frame: "justify-items-start",
    items: "items-start",
    text: "text-left",
  },
  center: {
    frame: "justify-items-center",
    items: "items-center",
    text: "text-center",
  },
  right: {
    frame: "justify-items-end",
    items: "items-end",
    text: "text-right",
  },
};

type VerticalPosition = keyof typeof VERTICAL_ALIGNMENT;
type HorizontalPosition = keyof typeof HORIZONTAL_ALIGNMENT;

type VideoProps = WeaverseElementProps & {
  layout?: "contained" | "full-width";
  contentWidth?: "design-default" | keyof typeof CONTENT_WIDTH_CLASSES;
  verticalPadding?: "design-default" | keyof typeof VERTICAL_PADDING_CLASSES;
  height?: "design-default" | "small" | "medium" | "large" | "custom";
  heightOnDesktop?: number;
  contentPosition?: `${VerticalPosition} ${HorizontalPosition}`;
  enableRadius?: boolean;
  cornerRadius?: number;
  video?: { url: string };
  poster?: WeaverseImage;
  mobilePoster?: WeaverseImage;
  overlayOpacity?: number;
  autoplay?: boolean;
  useContentBlocks?: boolean;
  children?: ReactNode;
  eyebrow?: string;
  heading?: string;
  headingLevel?: string;
  description?: string;
  buttonLabel?: string;
  buttonUrl?: string;
};

function PlaybackButton({
  playing,
  autoplay,
  videoId,
  onClick,
}: {
  playing: boolean;
  autoplay: boolean;
  videoId: string;
  onClick: () => void;
}) {
  let { t } = useTranslation();
  let key = playing ? "video.pause" : "video.play";
  let label = t(key);
  return (
    <Button
      variant="secondary"
      size="sm"
      aria-controls={videoId}
      className={cn(
        "soundx-video-action max-w-full wrap-anywhere",
        autoplay && "absolute bottom-1 end-4 z-10",
      )}
      onClick={onClick}
    >
      {label.trim() && label !== key
        ? label
        : playing
          ? STATIC_CONTENT.video.pause
          : STATIC_CONTENT.video.play}
    </Button>
  );
}

function VideoFrame({
  layout = "contained",
  contentWidth = VIDEO_DEFAULTS.contentWidth,
  height = VIDEO_DEFAULTS.height,
  heightOnDesktop = VIDEO_DEFAULTS.heightOnDesktop,
  contentPosition = VIDEO_DEFAULTS.contentPosition,
  enableRadius,
  cornerRadius,
  videoUrl,
  poster,
  mobilePoster,
  overlayOpacity = VIDEO_DEFAULTS.overlayOpacity,
  autoplay = VIDEO_DEFAULTS.autoplay,
  useContentBlocks,
  children,
  eyebrow,
  heading,
  headingLevel,
  description,
  buttonLabel,
  buttonUrl,
  studio,
}: VideoProps & { videoUrl?: string; studio?: boolean }) {
  let videoRef = useRef<HTMLVideoElement>(null);
  let videoId = useId();
  let manuallyControlled = useRef(false);
  let [playing, setPlaying] = useState(false);
  let [hasFrame, setHasFrame] = useState(false);

  let play = useCallback((video: HTMLVideoElement) => {
    void video.play().catch(() => {
      if (video.paused || video.error) setPlaying(false);
    });
  }, []);

  useEffect(() => {
    let video = videoRef.current;
    if (!video || !autoplay) return;

    let preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    function syncPlayback() {
      if (!video || manuallyControlled.current) return;
      if (preference.matches) {
        video.pause();
      } else {
        play(video);
      }
    }

    syncPlayback();
    preference.addEventListener("change", syncPlayback);
    return () => {
      preference.removeEventListener("change", syncPlayback);
      video.pause();
    };
  }, [autoplay, play]);

  let fullWidth = layout === "full-width";
  let { tag: Heading, typography } = resolveHeading(
    headingLevel,
    "h2",
    fullWidth ? "text-heading-h3 md:text-heading-h2" : "text-heading-h3",
  );
  let designWidth = contentWidth === "design-default";
  let [vertical, horizontal] = contentPosition.split(" ") as [
    VerticalPosition,
    HorizontalPosition,
  ];
  let alignment =
    HORIZONTAL_ALIGNMENT[horizontal] ?? HORIZONTAL_ALIGNMENT.center;
  let image = poster?.url
    ? poster
    : mobilePoster?.url
      ? mobilePoster
      : VIDEO_POSTERS[layout];
  let label = buttonLabel?.trim();
  let href = buttonUrl?.trim();
  let radius =
    enableRadius &&
    typeof cornerRadius === "number" &&
    Number.isFinite(cornerRadius)
      ? Math.min(40, Math.max(0, cornerRadius))
      : undefined;

  let frameStyle = {
    borderRadius: radius,
    ...(height === "custom" && {
      "--soundx-video-custom-height": `${Number.isFinite(heightOnDesktop) ? Math.min(800, Math.max(400, heightOnDesktop)) : VIDEO_DEFAULTS.heightOnDesktop}px`,
    }),
  } as CSSProperties;

  return (
    <div
      className={cn(
        "soundx-video-frame relative isolate grid grid-cols-1 overflow-hidden bg-text-main py-10 text-text-inverse",
        VERTICAL_ALIGNMENT[vertical] ?? VERTICAL_ALIGNMENT.center,
        alignment.frame,
        designWidth && (fullWidth ? "px-4" : "md:px-4"),
      )}
      data-video-height={height === "design-default" ? undefined : height}
      style={frameStyle}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        {image?.url && (
          <ResponsivePicture
            src={image.url}
            mobileSrc={poster?.url ? mobilePoster?.url : undefined}
            sizes="100vw"
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
        )}
        {videoUrl && (
          <video
            ref={videoRef}
            id={videoId}
            src={videoUrl}
            muted
            loop
            playsInline
            preload="none"
            onPlay={(event) => {
              let video = event.currentTarget;
              setPlaying(!video.paused && !video.ended);
            }}
            onPlaying={(event) => {
              let video = event.currentTarget;
              setPlaying(!video.paused && !video.error);
              if (!video.paused && !video.error) setHasFrame(true);
            }}
            onPause={() => setPlaying(false)}
            onError={() => {
              setPlaying(false);
              setHasFrame(false);
            }}
            onEnded={() => setPlaying(false)}
            onEmptied={() => {
              setPlaying(false);
              setHasFrame(false);
            }}
            className={cn(
              "absolute inset-0 size-full object-cover",
              !hasFrame && "invisible",
            )}
          />
        )}
        {(videoUrl || image?.url) && (
          <div
            className="absolute inset-0 bg-media-overlay"
            style={{
              opacity: Number.isFinite(overlayOpacity)
                ? Math.min(100, Math.max(0, overlayOpacity)) / 100
                : VIDEO_DEFAULTS.overlayOpacity / 100,
            }}
          />
        )}
      </div>
      <div
        className={cn(
          "box-border flex w-full min-w-0 flex-col",
          alignment.items,
          alignment.text,
          fullWidth ? "gap-10" : "gap-6",
          contentWidth === "design-default"
            ? fullWidth
              ? "px-1"
              : "max-w-[472px]"
            : CONTENT_WIDTH_CLASSES[contentWidth],
          contentWidth === "fixed" && "justify-self-center",
        )}
      >
        {/* The SDK passes undefined children for empty block trees. */}
        {useContentBlocks === true ? (
          <VIDEO_FULL_WIDTH.Provider value={fullWidth}>
            <div className="soundx-video-content flex w-full flex-col">
              {children}
            </div>
          </VIDEO_FULL_WIDTH.Provider>
        ) : (
          <>
            <div className={cn("flex w-full flex-col gap-6", alignment.items)}>
              {(heading || (fullWidth && eyebrow)) && (
                <div
                  className={cn("flex w-full flex-col gap-2", alignment.items)}
                >
                  {fullWidth && eyebrow && (
                    <p className="max-w-full wrap-break-word font-heading text-heading-title">
                      {eyebrow}
                    </p>
                  )}
                  {heading && (
                    <Heading
                      className={cn(
                        "max-w-full wrap-break-word font-heading",
                        typography,
                      )}
                    >
                      {heading}
                    </Heading>
                  )}
                </div>
              )}
              {description && (
                <p
                  className={cn(
                    "wrap-break-word font-sans",
                    fullWidth
                      ? "max-w-[min(100%,480px)] text-ui-base-medium"
                      : "max-w-full text-ui-base",
                  )}
                >
                  {description}
                </p>
              )}
            </div>
            {label && (
              <SectionAction
                href={href}
                variant="secondary"
                withBorder={false}
                className="soundx-video-action max-w-full wrap-anywhere duration-300"
              >
                {label}
              </SectionAction>
            )}
          </>
        )}
        {videoUrl && !studio && (
          <PlaybackButton
            autoplay={autoplay}
            playing={playing}
            videoId={videoId}
            onClick={() => {
              let video = videoRef.current;
              if (!video) return;
              manuallyControlled.current = true;
              if (video.paused || video.ended) {
                if (video.error) video.load();
                play(video);
              } else {
                video.pause();
              }
            }}
          />
        )}
      </div>
    </div>
  );
}

export default function Video({
  layout = "contained",
  verticalPadding = VIDEO_DEFAULTS.verticalPadding,
  video,
  headingLevel,
  children,
  className,
  ...rest
}: VideoProps) {
  let fullWidth = layout === "full-width";
  let videoUrl = video?.url?.trim();
  let instance = useItemInstance();
  let savedChildren = instance?.getSnapShot().children;
  let frame = (
    <VideoFrame
      key={videoUrl}
      {...rest}
      headingLevel={headingLevel}
      layout={layout}
      studio={instance?.weaverse.isDesignMode}
      videoUrl={videoUrl}
    >
      {Array.isArray(savedChildren) && !savedChildren.length ? null : children}
    </VideoFrame>
  );

  return (
    <section
      {...elementAttributes(rest)}
      data-video-layout={layout}
      className={cn(
        "soundx-video",
        verticalPadding === "design-default"
          ? fullWidth
            ? "py-12 min-[1024px]:py-20"
            : "md:py-14 min-[64rem]:py-20"
          : VERTICAL_PADDING_CLASSES[verticalPadding],
        className,
      )}
    >
      {fullWidth ? (
        frame
      ) : (
        <div className="soundx-video-container mx-auto w-full min-[64rem]:max-w-page min-[64rem]:px-8">
          {frame}
        </div>
      )}
    </section>
  );
}

export { schema } from "./schema";
