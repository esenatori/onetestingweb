import { put, del } from "@vercel/blob";

export async function uploadArtifact(
  executionId: string,
  filename: string,
  body: File | Blob | ReadableStream | ArrayBuffer,
  mimeType: string,
): Promise<{ url: string }> {
  const pathname = `executions/${executionId}/${Date.now()}-${filename}`;
  const blob = await put(pathname, body, {
    access: "public",
    contentType: mimeType,
  });
  return { url: blob.url };
}

export async function deleteArtifact(url: string): Promise<void> {
  await del(url);
}
