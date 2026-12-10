export const APPROVED_STAGING_PROJECT_REF: "qdbcdgtdkalashttdagt";
export const MANIFEST_NAME: "aethr-backup-manifest.json";
export const MANIFEST_FORMAT: "aethr-db-backup-manifest-v1";
export type BackupManifestFile = { name: string; sizeBytes: number; sha256: string };
export type BackupManifest = {
  format: typeof MANIFEST_FORMAT;
  projectRef: typeof APPROVED_STAGING_PROJECT_REF;
  createdAt: string;
  supabaseCliVersion: string;
  files: BackupManifestFile[];
};
export function createBackupManifest(input: {
  directory: string;
  projectRef: string;
  supabaseCliVersion: string;
  now?: Date;
}): Promise<BackupManifest>;
export function verifyBackupManifest(directory: string): Promise<{
  projectRef: string;
  createdAt: string;
  filesVerified: number;
}>;

export const SIGNATURE_NAME: string;
export function generateBackupSigningKeyPair(input: {
  privateKeyPath: string;
  publicKeyPath: string;
}): Promise<{ privateKeyPath: string; publicKeyPath: string }>;
export function signBackupManifest(input: {
  directory: string;
  privateKeyPath: string;
}): Promise<{ signaturePath: string; algorithm: "Ed25519" }>;
export function verifyBackupManifestSignature(input: {
  directory: string;
  publicKeyPath: string;
}): Promise<{ algorithm: "Ed25519"; signatureVerified: true }>;
