// Cancellation leaves only the producer's already-completed work in this fixture.
export const beyond = (produced, delivered) => produced - delivered;
