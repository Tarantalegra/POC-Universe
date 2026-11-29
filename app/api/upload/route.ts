// Видає одноразове підписане посилання, щоб браузер завантажив великий файл прямо в приватний Blob.
import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client";
import { guard } from "@/config";
import { check, fail } from "@/lib/server/guard";

export async function POST(request: Request) {
  const blocked = check(request, "upload");
  if (blocked) return blocked;
  try {
    const body = (await request.json()) as HandleUploadPresignedBody;
    const result = await handleUploadPresigned({
      body,
      request,
      getSignedToken: async (pathname) => {
        if (!pathname.startsWith("uploads/")) throw new Error("bad_request");
        const limits = { allowedContentTypes: ["audio/*", "video/*"], maximumSizeInBytes: guard.maxFileBytes };
        const token = await issueSignedToken({ pathname, operations: ["put"], validUntil: Date.now() + 15 * 60_000, ...limits });
        return { token, urlOptions: { ...limits, validUntil: Date.now() + 10 * 60_000, addRandomSuffix: true, allowOverwrite: false } };
      },
    });
    return Response.json(result);
  } catch (e) {
    console.error("upload token failed", e instanceof Error ? e.name : "error");
    return fail("server", 502);
  }
}
