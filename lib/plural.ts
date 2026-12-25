/** "1 gig", "2 gigs". */
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`
