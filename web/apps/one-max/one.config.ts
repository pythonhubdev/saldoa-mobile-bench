import type { OneProjectOptions } from 'one'

export default {
  web: { defaultRenderMode: 'ssg', inlineLayoutCSS: true },
  app: { name: 'SaldoaOne', version: '1.0.0' },
  react: { compiler: true },
  native: {
    app: { ios: { bundleId: 'in.saldoa.bench.one' }, android: { applicationId: 'in.saldoa.bench.one' } },
  },
} satisfies OneProjectOptions
