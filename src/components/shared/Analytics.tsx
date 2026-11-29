"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

/**
 * Optional analytics — nothing loads unless the operator supplies an id in the
 * environment. That keeps the default build free of third-party tracking (and
 * cookie-consent obligations) until someone deliberately opts in.
 */
export function Analytics({ ga4, metaPixel }: { ga4?: string; metaPixel?: string }) {
  const pathname = usePathname();
  if (!ga4 && !metaPixel) return null;

  return (
    <>
      {ga4 ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga4}',{page_path:'${pathname}'});`}
          </Script>
        </>
      ) : null}
      {metaPixel ? (
        <>
          <Script id="meta-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${metaPixel}');fbq('track','PageView');`}
          </Script>
        </>
      ) : null}
    </>
  );
}
