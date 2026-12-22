export type PublicItem = {
  kind: 'service' | 'product'
  name: string
  price: number | null
  duration: number | null
  image: string | null
  alt: string | null
}

export type PublicPortal = {
  slug: string
  branchSlug: string
  business: string
  location: string
  hours: string | null
  address: string | null
  description: string | null
  picture: 'studio-hero' | 'studio-services' | null
  palette: 'noir' | 'copper' | 'ivory' | null
  catalog: {
    theme: { name: string; description: string; dark: boolean; image?: string; alt?: string } | null
    items: PublicItem[]
  }
  team: { name: string; title: string }[]
  locations: { slug: string; name: string }[]
}

export function validSlug(value: string) {
  return value.length <= 60 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
}

export function publicImage(value: string | null | undefined) {
  return value?.startsWith('data:image/png;base64,') ? value : undefined
}
