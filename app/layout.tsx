import { CartProvider } from "components/cart/cart-context";
import { Navbar } from "components/layout/navbar";
import { WelcomeToast } from "components/welcome-toast";
import { GeistSans } from "geist/font/sans";
import { getCart } from "lib/shopify";
import { baseUrl } from "lib/utils";
import { ReactNode, Suspense } from "react";
import { Toaster } from "sonner";
import "./globals.css";

const { SITE_NAME } = process.env;

export const metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: SITE_NAME!,
    template: `%s | ${SITE_NAME}`,
  },
  robots: {
    follow: true,
    index: true,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const cartPromise = getCart();

  return (
    <html lang="pt-BR" className={GeistSans.variable}>
      <body className="bg-neutral-50 text-black selection:bg-teal-300 dark:bg-neutral-900 dark:text-white dark:selection:bg-pink-500 dark:selection:text-white">
        <CartProvider cartPromise={cartPromise}>
          <Suspense fallback={null}>
            <Navbar />
          </Suspense>
          <main>
            <Suspense fallback={null}>{children}</Suspense>
            <Suspense fallback={null}>
              <Toaster closeButton />
            </Suspense>
            <Suspense fallback={null}>
              <WelcomeToast />
            </Suspense>
          </main>
        </CartProvider>
      </body>
    </html>
  );
}
