import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseHost = supabaseUrl ? new URL(supabaseUrl).hostname : undefined;

const nextConfig: NextConfig = {
  async redirects() {
    return [{
      source: "/:path*",
      has: [{ type: "host", value: "web-project-omega-ruby-60.vercel.app" }],
      destination: "https://syun-archive.vercel.app/:path*",
      permanent: true,
    }];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ],
      },
      {
        source: "/auth/recovery",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      {
        source: "/reset-password",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
    ];
  },
  images: {
    // Vercel Image Optimization 대신 자체 WebP 사본과 캐시를 사용합니다.
    loader: "custom",
    loaderFile: "./src/lib/imageLoader.ts",
    deviceSizes: [640, 960, 1280, 1920],
    imageSizes: [96, 256, 384],
    remotePatterns: [
      { protocol: "https", hostname: "shared.akamai.steamstatic.com", port: "", pathname: "/store_item_assets/steam/apps/**" },
      { protocol: "https", hostname: "www.keychron.com", port: "", pathname: "/cdn/shop/**" },
      { protocol: "https", hostname: "www.kleankanteen.com", port: "", pathname: "/cdn/shop/**" },
      { protocol: "https", hostname: "www.manduka.com", port: "", pathname: "/cdn/shop/**" },
      { protocol: "https", hostname: "www.ikea.com", port: "", pathname: "/**/images/products/**" },
      { protocol: "https", hostname: "cdn.shopify.com", port: "", pathname: "/s/files/1/0493/9834/9974/**" },
      { protocol: "https", hostname: "www.gotokyo.org", port: "", pathname: "/en/spot/**" },
      { protocol: "https", hostname: "www.osakacastle.net", port: "", pathname: "/sns.jpg" },
      { protocol: "https", hostname: "www.kiyomizudera.or.jp", port: "", pathname: "/en/img/common/ogp/**" },
      { protocol: "https", hostname: "www.bonif.co.kr", port: "", pathname: "/static/assets/images/**" },
      { protocol: "https", hostname: "onionkr.com", port: "", pathname: "/kalogo.png" },
      { protocol: "https", hostname: "terarosa.com", port: "", pathname: "/common/img/**" },
      { protocol: "https", hostname: "www.isaac-toast.co.kr", port: "", pathname: "/img/**" },
      ...(supabaseHost
        ? [
            {
              protocol: "https" as const,
              hostname: supabaseHost,
              port: "",
              pathname: "/**",
            },
          ]
        : []),
      {
        protocol: "https",
        hostname: "maps.googleapis.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "places.googleapis.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.googleusercontent.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "s4.anilist.co",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "ddragon.leagueoflegends.com",
        port: "",
        pathname: "/cdn/**",
      },
    ],
  },
};

export default nextConfig;
