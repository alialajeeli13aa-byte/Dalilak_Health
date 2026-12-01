import type { Metadata } from "next";
import { getI18n } from "@/i18n/server";
import { getDictionary, localeFrom } from "@/i18n";
import { PageHeader, Panel } from "@/components/dashboard/form-parts";
import { requireSuperAdmin } from "@/lib/auth";
import { paymentConfigured } from "@/lib/data/queries";
import { getStore } from "@/lib/data/store";
import { PaymentForm } from "./payment-form";

export async function generateMetadata({ params }: PageProps<"/[lang]/admin/payments">): Promise<Metadata> {
  return { title: getDictionary(localeFrom((await params).lang)).admin.payments.title };
}

export default async function AdminPayments() {
  await requireSuperAdmin();
  const { t } = await getI18n();
  const P = t.admin.payments;
  const settings = getStore().paymentSettings;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={P.title} description={P.description} />
      {!paymentConfigured() && <p className="rounded-card border border-closing/40 bg-closing/10 p-4 text-closing-text">{P.notSet}</p>}
      <Panel>
        <PaymentForm
          initial={{
            bankName: settings.bankName,
            accountHolder: settings.accountHolder,
            accountNumber: settings.accountNumber,
            iban: settings.iban ?? "",
            instructions: settings.instructions ?? "",
          }}
        />
      </Panel>
    </div>
  );
}
