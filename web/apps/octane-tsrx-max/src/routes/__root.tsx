import { Body, Head, HeadContent, Html, Scripts, createRootRoute } from '@octanejs/tanstack-router'
import '../app/app.css'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { title: 'Saldoa' },
    ],
  }),
  shellComponent: RootDocument,
})

function RootDocument(props: { children?: unknown }) {
  return (
    <Html lang="en">
      <Head>
        <HeadContent />
      </Head>
      <Body>
        {props.children}
        <Scripts />
      </Body>
    </Html>
  )
}
