import { Suspense } from "react";
import QueueClient from "./QueueClient";

async function Inner({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <QueueClient slug={slug} />;
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-md p-6">
          <div className="skeleton" style={{ height: 160 }} />
        </main>
      }
    >
      <Inner params={params} />
    </Suspense>
  );
}