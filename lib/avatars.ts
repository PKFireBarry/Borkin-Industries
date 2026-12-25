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
