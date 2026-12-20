import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import withSerwistInit from "@serwist/next";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
});

const LOCALE_PATTERN = ":locale(ru|en)";

const nextConfig: NextConfig = {
  // Legacy URLs before the portal split. Runs before middleware; first match wins, so specific rules go first.
  async redirects() {
    return [
      ...["login", "register", "reset-password"].map((page) => ({
        source: `/${LOCALE_PATTERN}/bridge/${page}`,
        destination: `/:locale/account/${page}`,
        permanent: true,
      })),
      {
        source: `/${LOCALE_PATTERN}/bridge/:path*`,
        destination: "/:locale/chronicles/bridge/:path*",
        permanent: true,
      },
      {
        source: `/${LOCALE_PATTERN}/bridge`,
        destination: "/:locale/chronicles/bridge",
        permanent: true,
      },
      {
        source: `/${LOCALE_PATTERN}/play/:path*`,
        destination: "/:locale/chronicles/play/:path*",
        permanent: true,
      },
      {
        source: `/${LOCALE_PATTERN}/play`,
        destination: "/:locale/chronicles/play",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "19000",
        pathname: "/gamehubber/**",
      },
    ],
  },
};

export default withSerwist(withNextIntl(nextConfig));
