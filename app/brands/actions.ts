"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getClientToLink } from "@/lib/brands/linked-client";
import { prisma } from "@/lib/db/prisma";
import { parseBrandFormData, type BrandFormState } from "@/lib/brands/validation";
import { getI18n } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/translate";

function getBrandActionErrorMessage(error: unknown, t: Translate) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
    return t("Brand not found. It may have been removed.");
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return t("This client already has a consulting brand. Open it from the client's consulting audit button.");
  }

  console.error(error);

  return t("Unable to save the brand right now. Please review the fields and try again.");
}

export async function createBrandAction(
  _previousState: BrandFormState,
  formData: FormData,
): Promise<BrandFormState> {
  const { t } = await getI18n();
  const parsed = parseBrandFormData(formData, t);

  if (!parsed.success) {
    return parsed.state;
  }

  // Opened from a client's consulting button: link the brand to that (server-verified) client.
  const client = await getClientToLink();
  let brandId: string;

  try {
    const brand = await prisma.brand.create({
      data: { ...parsed.data, workbenchClientId: client?.id ?? null },
      select: {
        id: true,
      },
    });

    brandId = brand.id;
  } catch (error) {
    return {
      ok: false,
      message: getBrandActionErrorMessage(error, t),
    };
  }

  revalidatePath("/brands");
  redirect(`/brands/${brandId}`);
}

export async function updateBrandAction(
  brandId: string,
  _previousState: BrandFormState,
  formData: FormData,
): Promise<BrandFormState> {
  const { t } = await getI18n();
  const parsed = parseBrandFormData(formData, t);

  if (!parsed.success) {
    return parsed.state;
  }

  try {
    await prisma.brand.update({
      where: {
        id: brandId,
      },
      data: parsed.data,
      select: {
        id: true,
      },
    });
  } catch (error) {
    return {
      ok: false,
      message: getBrandActionErrorMessage(error, t),
    };
  }

  revalidatePath("/brands");
  revalidatePath(`/brands/${brandId}`);
  redirect(`/brands/${brandId}`);
}
