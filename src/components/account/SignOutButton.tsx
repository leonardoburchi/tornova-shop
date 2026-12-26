"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { authClient } from "@/lib/auth-client";
import s from "@/components/shop/shop.module.css";

export function SignOutButton() {
  const t = useTranslations("Auth");
  const router = useRouter();

  return (
    <button
      className={s.linkBtn}
      type="button"
      onClick={async () => {
        await authClient.signOut();
        router.push("/");
        router.refresh();
      }}
    >
      {t("signOut")}
    </button>
  );
}
