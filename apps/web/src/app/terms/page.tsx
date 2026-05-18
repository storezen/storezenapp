import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { AnimatedSection } from "@/components/ui/motion";

export default function TermsPage() {
  return (
    <>
      <MarketingNavbar />
      <main className="bg-zinc-950 pt-24">
        <section className="py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <AnimatedSection>
              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                Terms of Service
              </h1>
              <p className="mt-2 text-sm text-zinc-500">Last updated: May 18, 2026</p>
            </AnimatedSection>

            <div className="mt-12 space-y-8 text-sm leading-relaxed text-zinc-400">
              <AnimatedSection delay={1}>
                <h2 className="text-xl font-bold text-white">1. Acceptance of Terms</h2>
                <p className="mt-3">
                  By accessing or using StorezenPK (&ldquo;the Platform&rdquo;), you agree to be bound by these Terms of Service. If you do not agree, you may not use the Platform. These terms apply to all users, including store owners, customers, and visitors.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={2}>
                <h2 className="text-xl font-bold text-white">2. Account Registration</h2>
                <p className="mt-3">
                  To use the Platform, you must create an account with accurate and complete information. You are responsible for maintaining the confidentiality of your login credentials and for all activities under your account. You must notify us immediately of any unauthorized use.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={3}>
                <h2 className="text-xl font-bold text-white">3. Services</h2>
                <p className="mt-3">
                  StorezenPK provides an e-commerce platform that enables users to create and manage online stores, process orders, accept payments, and access analytics. We reserve the right to modify, suspend, or discontinue any feature at any time with reasonable notice.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={4}>
                <h2 className="text-xl font-bold text-white">4. User Responsibilities</h2>
                <p className="mt-3">
                  You agree to use the Platform in compliance with all applicable laws and regulations. You must not: use the Platform for any illegal purpose; infringe on intellectual property rights; distribute malware or harmful code; engage in any activity that disrupts or interferes with the Platform.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={5}>
                <h2 className="text-xl font-bold text-white">5. Fees and Payments</h2>
                <p className="mt-3">
                  Fees for paid plans are billed in advance on a monthly or annual basis as selected. All fees are non-refundable except as expressly stated in our refund policy. We may change our fees with 30 days&apos; notice. Continued use after the fee change constitutes acceptance.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={6}>
                <h2 className="text-xl font-bold text-white">6. Intellectual Property</h2>
                <p className="mt-3">
                  The Platform, including its code, design, logos, and content, is owned by StorezenPK and protected by intellectual property laws. You retain ownership of your store content, products, and customer data. You grant us a license to host and display your content on the Platform.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={7}>
                <h2 className="text-xl font-bold text-white">7. Limitation of Liability</h2>
                <p className="mt-3">
                  StorezenPK shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Platform. Our total liability shall not exceed the fees paid by you in the 12 months preceding the claim.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={8}>
                <h2 className="text-xl font-bold text-white">8. Termination</h2>
                <p className="mt-3">
                  Either party may terminate this agreement at any time. Upon termination, your access to the Platform will be revoked. We will provide you with a reasonable period to export your data. We may terminate immediately for violation of these terms.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={9}>
                <h2 className="text-xl font-bold text-white">9. Changes to Terms</h2>
                <p className="mt-3">
                  We reserve the right to update these terms at any time. We will notify users of material changes via email or platform notification. Continued use after changes take effect constitutes acceptance of the new terms.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={10}>
                <h2 className="text-xl font-bold text-white">10. Contact</h2>
                <p className="mt-3">
                  For questions about these terms, please contact us at hello@storezen.pk or through our contact page.
                </p>
              </AnimatedSection>
            </div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </>
  );
}
