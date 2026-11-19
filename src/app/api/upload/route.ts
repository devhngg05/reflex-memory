import { apiHandler, json } from "@/lib/api";
import { ApiError } from "@/lib/api-error";
import { requireUser } from "@/lib/session-guard";
import { storeUploadedImage, uploadAssetTypeSchema } from "@/lib/upload-service";

export async function POST(request: Request) {
  return apiHandler(request, async () => {
    const me = await requireUser({ api: true });

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      throw new ApiError(400, "VALIDATION_ERROR", "Dữ liệu tải lên phải là FormData hợp lệ.");
    }

    const assetType = uploadAssetTypeSchema.parse(formData.get("type"));
    if (assetType === "logo" && me.role !== "ADMIN") {
      throw new ApiError(
        403,
        "FORBIDDEN",
        "Chỉ quản trị viên được phép tải lên logo thương hiệu.",
      );
    }

    const rawFile = formData.get("file");
    if (!(rawFile instanceof File)) {
      throw new ApiError(400, "VALIDATION_ERROR", "Vui lòng đính kèm tệp ảnh hợp lệ.");
    }

    const uploaded = await storeUploadedImage(rawFile, assetType);
    return json(uploaded);
  });
}
