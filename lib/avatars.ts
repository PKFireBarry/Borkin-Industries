/** Felt pets people can use as their picture. The files are in public/avatars. */
export const AVATARS = [
  { id: 'dog-brown', name: 'Brown dog' },
  { id: 'dog-black', name: 'Black and white dog' },
  { id: 'cat-orange', name: 'Orange cat' },
  { id: 'cat-gray', name: 'Gray cat' },
  { id: 'rabbit', name: 'Rabbit' },
  { id: 'guinea-pig', name: 'Guinea pig' },
  { id: 'bird', name: 'Parrot' },
  { id: 'turtle', name: 'Turtle' },
  { id: 'lizard', name: 'Bearded dragon' },
  { id: 'horse', name: 'Horse' },
  { id: 'pig', name: 'Pig' },
  { id: 'fish', name: 'Goldfish' },
].map((avatar) => ({ ...avatar, url: `/avatars/${avatar.id}.svg` }))

/** The picture that came with someone's sign-in, such as their Google one. Email sign-ups have none. */
export const accountPicture = (user?: { hasImage?: boolean; imageUrl?: string } | null) =>
  (user?.hasImage && user.imageUrl) || ''

// The start of a Clerk address for the initials it draws when there is no photo.
const CLERK_INITIALS = 'https://img.clerk.com/eyJ0eXBlIjoiZGVmYXVsdCI'

/** Photos and tax forms from before files moved off Firebase, which no longer open. */
export const isLostFile = (url?: string | null) => Boolean(url?.startsWith('https://firebasestorage.googleapis.com/'))

/** Whether a picture is a real one, not an avatar or the initials that stand in for one. */
export const isRealPicture = (url?: string | null) =>
  Boolean(url) && !isLostFile(url) && !url!.startsWith('/avatars/') && !url!.startsWith(CLERK_INITIALS)
