import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { AnimatedSection } from "@/components/ui/motion";

export default function PrivacyPage() {
  return (
    <>
      <MarketingNavbar />
      <main className="bg-zinc-950 pt-24">
        <section className="py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <AnimatedSection>
              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                Privacy Policy
              </h1>
              <p className="mt-2 text-sm text-zinc-500">Last updated: May 18, 2026</p>
            </AnimatedSection>

            <div className="mt-12 space-y-8 text-sm leading-relaxed text-zinc-400">
              <AnimatedSection delay={1}>
                <h2 className="text-xl font-bold text-white">1. Information We Collect</h2>
                <p className="mt-3">
                  We collect information you provide when creating an account, including your name, email address, phone number, and business details. We also collect information about your use of the Platform, including store activity, orders, and analytics data.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={2}>
                <h2 className="text-xl font-bold text-white">2. How We Use Your Information</h2>
                <p className="mt-3">
                  We use your information to provide and improve the Platform, process transactions, send notifications, communicate with you about your account, and comply with legal obligations. We do not sell your personal information to third parties.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={3}>
                <h2 className="text-xl font-bold text-white">3. Data Sharing</h2>
                <p className="mt-3">
                  We may share your information with third-party service providers who help us operate the Platform (payment processors, hosting providers, analytics services). These providers are contractually bound to protect your data and use it only for the services we request.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={4}>
                <h2 className="text-xl font-bold text-white">4. Data Security</h2>
                <p className="mt-3">
                  We implement industry-standard security measures including encryption, access controls, and regular security audits to protect your data. However, no method of transmission over the internet is 100% secure, and we cannot guarantee absolute security.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={5}>
                <h2 className="text-xl font-bold text-white">5. Data Retention</h2>
                <p className="mt-3">
                  We retain your data for as long as your account is active or as needed to provide services. After account termination, we retain your data for a reasonable period to allow for data export and legal compliance before permanent deletion.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={6}>
                <h2 className="text-xl font-bold text-white">6. Your Rights</h2>
                <p className="mt-3">
                  You have the right to access, correct, or delete your personal data. You can export your data at any time from your account settings. You may also request that we stop processing your data, subject to legal obligations.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={7}>
                <h2 className="text-xl font-bold text-white">7. Cookies</h2>
                <p className="mt-3">
                  We use cookies and similar technologies to enhance your experience, analyze usage, and support marketing efforts. You can control cookie preferences through your browser settings. Disabling cookies may affect Platform functionality.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={8}>
                <h2 className="text-xl font-bold text-white">8. Third-Party Links</h2>
                <p className="mt-3">
                  The Platform may contain links to third-party websites. We are not responsible for the privacy practices of these websites. We encourage you to review their privacy policies before providing any personal information.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={9}>
                <h2 className="text-xl font-bold text-white">9. Changes to This Policy</h2>
                <p className="mt-3">
                  We may update this Privacy Policy from time to time. We will notify you of material changes via email or a notice on the Platform. Your continued use after changes take effect constitutes acceptance of the updated policy.
                </p>
              </AnimatedSection>

              <AnimatedSection delay={10}>
                <h2 className="text-xl font-bold text-white">10. Contact Us</h2>
                <p className="mt-3">
                  If you have any questions about this Privacy Policy or our data practices, please contact us at hello@storezen.pk or through our contact page.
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
