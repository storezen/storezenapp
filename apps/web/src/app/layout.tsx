import "./globals.css";
import "@/styles/design-system.css";
import { Rubik, Nunito_Sans, Noto_Nastaliq_Urdu } from "next/font/google";
import { Providers } from "@/app/providers";

const rubik = Rubik({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-rubik",
  display: "swap",
});

const nunito = Nunito_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-nunito",
  display: "swap",
});

const urdu = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "500", "600"],
  variable: "--font-urdu",
  display: "swap",
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${rubik.variable} ${nunito.variable} ${urdu.variable}`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
