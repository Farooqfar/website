import type { NextRequest } from "next/server";
import { adminWrite } from "@/lib/server/admin";
import { ApiError, handle, json } from "@/lib/server/security";
import { MAX_UPLOAD_BYTES, saveUpload } from "@/lib/server/uploads";

// POST /api/admin/uploads: one picture as multipart form data (field
// "file"). Answers with the path to save on the category, sub-category or
// product. Product and content staff can upload.
export async function POST(req: NextRequest) {
  return handle(async () => {
    await adminWrite(req, "products", "uploads", 40);
    const type = req.headers.get("content-type") ?? "";
    if (!type.toLowerCase().startsWith("multipart/form-data")) {
      throw new ApiError(415, "unsupported_type", "Send the picture as form data.");
    }
    if (Number(req.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES + 64 * 1024) {
      throw new ApiError(413, "too_large", "Pictures can be up to 6 MB.", { file: ["Use a picture under 6 MB"] });
    }
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) throw new ApiError(422, "no_file", "Choose a picture to upload.", { file: ["Choose a picture"] });
    const src = await saveUpload(file);
    return json({ src }, { status: 201 });
  });
}
