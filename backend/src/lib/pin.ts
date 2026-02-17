import * as bcrypt from 'bcrypt'

const SALT_ROUNDS = 12 // Security parameter: higher = slower but more secure

/**
 * Hash a PIN for storage
 * @param pin The plaintext 4-digit PIN
 * @returns Object with hash and salt
 */
export async function hashPin(pin: string): Promise<{ hash: string; salt: string }> {
  // Validate PIN format
  if (!/^\d{4}$/.test(pin)) {
    throw new Error('PIN must be exactly 4 digits')
  }

  const salt = await bcrypt.genSalt(SALT_ROUNDS)
  const hash = await bcrypt.hash(pin, salt)

  return { hash, salt }
}

/**
 * Verify a plaintext PIN against stored hash
 * @param pin The plaintext PIN to verify
 * @param hash The stored hash from database
 * @returns True if PIN matches
 */
export async function verifyPin(pin: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pin, hash)
}

/**
 * Migrate existing plaintext PINs to hashed format
 * Used in data migration script
 */
export async function migratePin(plainPin: string): Promise<{ hash: string; salt: string }> {
  return hashPin(plainPin)
}
