import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <h1 className="font-display text-4xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-4 text-muted-foreground">That page does not exist.</p>
      <Link href="/" className={`${buttonVariants()} mt-8`}>Back to the home page</Link>
    </div>
  );
}
