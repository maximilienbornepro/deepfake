// Controllers are implemented directly in routes for simplicity
// This file serves as documentation for the profile API endpoints

/**
 * Profile Controller - API Endpoints
 *
 * POST /api/profiles
 * Create a new profile
 * Body: { name: string }
 * File: image (multipart/form-data) - required
 * Response: Profile object
 *
 * GET /api/profiles
 * List all profiles
 * Response: Profile[]
 *
 * GET /api/profiles/:id
 * Get profile details by ID
 * Response: Profile object
 *
 * DELETE /api/profiles/:id
 * Delete a profile
 * Response: { success: true }
 *
 * GET /api/profiles/:id/image
 * Get profile image
 * Response: Image file
 */

export {};
