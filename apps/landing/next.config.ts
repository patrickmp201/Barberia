import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  output: 'standalone',
  turbopack: { root: process.cwd() },
}

export default config
