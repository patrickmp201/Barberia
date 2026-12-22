import type { Metadata } from 'next'
import { connection } from 'next/server'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/teko/500.css'
import '@fontsource/teko/600.css'
import '@fontsource/montserrat/500.css'
import '@fontsource/montserrat/600.css'
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/500-italic.css'
import '@fontsource/cormorant-garamond/600.css'
import './globals.css'

export const metadata: Metadata = {
  title: 'Barberías | Portal y configuración empresarial',
  description: 'Consulta servicios y productos publicados por cada negocio.',
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection()
  return <html lang="es"><body>{children}</body></html>
}
