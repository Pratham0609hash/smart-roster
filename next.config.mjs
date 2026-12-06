/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [{ source: "/", destination: "/setup", permanent: false }];
  },
};

export default nextConfig;
