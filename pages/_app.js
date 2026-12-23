import "@/styles/globals.css";
import "@/styles/app.css";
import "leaflet/dist/leaflet.css";
import Head from "next/head";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { I18nProvider } from "@/contexts/I18nContext";
import { AppDataProvider } from "@/contexts/AppDataContext";
import AppShell from "@/components/AppShell";
import ErrorBoundary from "@/components/ErrorBoundary";

export default function App({ Component, pageProps }) {
  return (
    <ErrorBoundary>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0, viewport-fit=cover" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <title>Agro Hands Field Sales</title>
      </Head>
      <I18nProvider>
        <ThemeProvider>
          <AppDataProvider>
            <AppShell>
              <Component {...pageProps} />
            </AppShell>
          </AppDataProvider>
        </ThemeProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}
