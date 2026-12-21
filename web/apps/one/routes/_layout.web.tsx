import { Head, Slot } from 'one'

export default function Layout() {
  return (
    <>
      <Head>
        <title>Saldoa</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      </Head>
      <Slot />
    </>
  )
}
