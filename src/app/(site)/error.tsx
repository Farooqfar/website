"use client";

import { useEffect } from "react";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <Container className="py-24 text-center lg:py-32">
        <h1 className="text-3xl font-semibold text-black">Something went wrong</h1>
        <p className="mx-auto mt-3 max-w-md text-sm/6 text-gray-600">
          This page didn&apos;t load properly. Try again, and if it keeps happening, contact us.
        </p>
        <Button size="md" className="mt-8" onClick={() => reset()}>
          Try again
        </Button>
      </Container>
    </main>
  );
}
