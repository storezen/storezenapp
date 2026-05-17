import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto my-20 flex max-w-md flex-col items-center text-center">
      <h1 className="text-7xl font-extrabold text-gray-200">404</h1>
      <h2 className="-mt-4 text-xl font-semibold">Page not found</h2>
      <p className="mt-2 text-sm text-gray-500">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
      >
        Back to home
      </Link>
    </div>
  );
}
