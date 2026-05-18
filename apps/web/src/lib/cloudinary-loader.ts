interface CloudinaryLoaderParams {
  src: string;
  width: number;
  quality?: number;
}

export default function cloudinaryLoader({ src, width, quality }: CloudinaryLoaderParams): string {
  if (!src.startsWith("https://res.cloudinary.com/")) {
    return src;
  }

  const params = [`w_${width}`, "f_auto", `q_${quality ?? 80}`];
  const url = new URL(src);
  const parts = url.pathname.split("/upload/");
  if (parts.length === 2) {
    return `${parts[0]}/upload/${params.join(",")}/${parts[1]}`;
  }

  return src;
}
