import { NextRequest } from "next/server";
import { adminGuard } from "@/lib/api-guard";
import { getAdminStorage, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { errorResponse, json } from "@/lib/http";

export async function POST(request: NextRequest) {
  try {
    await adminGuard();
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return json({ error: "file required" }, 400);
    if (isFirebaseAdminConfigured()) {
      const storage = getAdminStorage();
      const bucket = storage!.bucket();
      const path = `products/${Date.now()}-${file.name}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      const obj = bucket.file(path);
      await obj.save(buffer, { contentType: file.type, public: true });
      const url = `https://storage.googleapis.com/${bucket.name}/${path}`;
      return json({ url });
    }
    const bytes = Buffer.from(await file.arrayBuffer()).toString("base64");
    return json({
      url: `data:${file.type};base64,${bytes.slice(0, 40)}...`,
      warning:
        "Firebase Storage is not configured. Upload the image to Storage or use a public URL in the product form.",
    });
  } catch (error) {
    return errorResponse(error);
  }
}
