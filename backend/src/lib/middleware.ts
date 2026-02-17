// Legacy file - middleware moved to backend/src/middleware/
// Re-exporting for backward compatibility
export { authPlugin, requireAuth as isAuthenticated, requireRole as hasRole } from '../middleware/auth'
