const isPrivateKey = (key: string) => /^(avatars|medical)\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\.(webp|png|jpg|pdf)$/.test(key);
const ownsStorageKey = (key: string, purpose: "avatars" | "medical", clinicId: string, patientId: string) => isPrivateKey(key) && key.startsWith(`${purpose}/${clinicId}/${patientId}/`);

export { isPrivateKey, ownsStorageKey };
