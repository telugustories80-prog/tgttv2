/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      { source: '/index.php', destination: '/', permanent: true },
      { source: '/login.php', destination: '/login', permanent: true },
      { source: '/register.php', destination: '/signup', permanent: true },
      { source: '/forgot.php', destination: '/forgot-password', permanent: true },
      { source: '/about.php', destination: '/about', permanent: true },
      { source: '/contact.php', destination: '/contact', permanent: true },
      { source: '/authors.php', destination: '/authors', permanent: true },
      { source: '/categories.php', destination: '/categories', permanent: true },
      { source: '/dashboard.php', destination: '/dashboard', permanent: true },
      { source: '/author.php', destination: '/author', permanent: true },
      { source: '/admin.php', destination: '/admin', permanent: true },
      {
        source: '/story.php',
        has: [{ type: 'query', key: 'slug', value: '(?<slug>.*)' }],
        destination: '/story/:slug',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
