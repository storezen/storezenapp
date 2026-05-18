"use client";

import { useMemo } from "react";
import Image, { type ImageProps } from "next/image";
import { maybeResizeCdnUrl, shouldUnoptimizeImageSrc } from "@/lib/images";

export function CdnImage({ src, alt, unoptimized, width, height, ...rest }: ImageProps) {
  const bypass = unoptimized ?? (typeof src === "string" ? shouldUnoptimizeImageSrc(src) : false);
  const resizedSrc = useMemo(() => {
    if (bypass && width && typeof width === "number" && typeof src === "string") {
      return maybeResizeCdnUrl(src, width);
    }
    return src;
  }, [src, bypass, width]);

  if (typeof src !== "string") {
    return <Image src={src} alt={alt} width={width} height={height} {...rest} />;
  }
  if (!src) return null;

  if (bypass && !height) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={resizedSrc as string}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        {...(rest as React.ImgHTMLAttributes<HTMLImageElement>)}
      />
    );
  }

  return (
      <Image
        src={resizedSrc as string}
        alt={alt}
        unoptimized={bypass}
      width={width}
      height={height}
      sizes={rest.sizes ?? (width && typeof width === "number" ? `${width}px` : "100vw")}
      {...rest}
    />
  );
}
