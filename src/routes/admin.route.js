import express from "express";
import multer from "multer";
import requireAdmin from "../middleware/auth.middleware.js";
import { createRateLimit } from "../middleware/rateLimit.middleware.js";
import {
    adminLogin,
    adminLogout,
    getCurrentAdmin,
    getAdminStats,
    addProject,
    updateProject,
    deleteProject,
    addCertificate,
    updateCertificate,
    deleteCertificate,
    getAllProjects,
    getAllCertificates,
    addMessage,
    getAllMessages,
    markMessageRead,
    deleteMessage,
    addInWorkingProject,
    updateInWorkingProject,
    deleteInWorkingProject,
    getAllInWorkingProjects,
    getHeroSection,
    updateHeroSection,
    getPortfolioSections,
    updatePortfolioSections,
} from '../controllers/admin.controller.js';

const router = express.Router();

// Images are kept in memory and then uploaded to ImageKit.
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 6 * 1024 * 1024 },
    fileFilter(req, file, callback) {
        if (!file.mimetype?.startsWith('image/')) {
            callback(new Error('Only image files are allowed'));
            return;
        }
        callback(null, true);
    },
});

// Protect the login and the public contact form from abuse.
const loginLimiter = createRateLimit({
    windowMs: 15 * 60 * 1000,
    max: 12,
    message: 'Too many login attempts. Please try again in a few minutes.',
});

const messageLimiter = createRateLimit({
    windowMs: 10 * 60 * 1000,
    max: 8,
    message: 'Too many messages sent. Please try again later.',
});

// ---------- Auth ----------
router.post("/login", loginLimiter, adminLogin);
router.post("/logout", adminLogout);
router.get("/session", requireAdmin, getCurrentAdmin);
router.get("/stats", requireAdmin, getAdminStats);

// ---------- Hero ----------
router.get("/hero", getHeroSection);
router.put("/hero", requireAdmin, updateHeroSection);

// ---------- Portfolio sections ----------
router.get("/portfolio-sections", getPortfolioSections);
router.put("/portfolio-sections", requireAdmin, updatePortfolioSections);

// ---------- Projects ----------
router.post("/add-project", requireAdmin, upload.single('image'), addProject);
router.get("/projects", getAllProjects);
router.put("/projects/:id", requireAdmin, upload.single('image'), updateProject);
router.delete("/projects/:id", requireAdmin, deleteProject);

// ---------- In-working projects ----------
router.post("/add-w-project", requireAdmin, upload.single('image'), addInWorkingProject);
router.get("/in-working-projects", getAllInWorkingProjects);
router.put("/in-working-projects/:id", requireAdmin, upload.single('image'), updateInWorkingProject);
router.delete("/in-working-projects/:id", requireAdmin, deleteInWorkingProject);

// ---------- Certificates ----------
router.post("/add-certificate", requireAdmin, upload.array('images', 2), addCertificate);
router.get("/certificates", getAllCertificates);
router.put("/certificates/:id", requireAdmin, upload.fields([
    { name: 'images', maxCount: 1 },
    { name: 'logo', maxCount: 1 },
]), updateCertificate);
router.delete("/certificates/:id", requireAdmin, deleteCertificate);

// ---------- Messages ----------
router.post("/message", messageLimiter, addMessage);
router.get("/all-messages", requireAdmin, getAllMessages);
router.patch("/all-messages/:id/read", requireAdmin, markMessageRead);
router.delete("/all-messages/:id", requireAdmin, deleteMessage);

export default router;
