import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import Admin from '../models/admin.model.js';
import Project from '../models/project.model.js';
import UploadImage from '../services/uploadImage.service.js';
import generateToken from '../services/token.service.js';
import Certificate from '../models/certificate.model.js';
import Message from '../models/message.model.js';
import InWorkingProject from '../models/inWorkingProject.model.js';
import Hero from '../models/hero.model.js';
import PortfolioSections from '../models/portfolioSections.model.js';

// Helper function to safely parse arrays from FormData
const parseArrayInput = (input) => {
    if (!input) return [];
    if (Array.isArray(input)) return input;
    if (typeof input === 'string') {
        try {
            return JSON.parse(input);
        } catch (e) {
            return input.split(',').map(item => item.trim()).filter(Boolean);
        }
    }
    return [];
};

// ==========================================
// ADMIN LOGIN
// ==========================================
export const adminLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const admin = await Admin.findOne({ email });
        if (!admin) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const isPasswordValid = await bcrypt.compare(password, admin.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const token = generateToken(admin._id, admin.email);

        // Cookie options for security
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            maxAge: 3600000 // 1 hour
        });

        // Filter out sensitive data (password) before responding
        const adminData = {
            _id: admin._id,
            email: admin.email,
            name: admin.name || 'Admin'
        };

        return res.status(200).json(adminData);
    } catch (error) {
        console.error('Error during admin login:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const getCurrentAdmin = async (req, res) => {
    try {
        const admin = await Admin.findById(req.admin.id).select('_id email name');
        if (!admin) {
            return res.status(401).json({ message: 'Admin account not found' });
        }
        return res.status(200).json({ _id: admin._id, email: admin.email, name: admin.name || 'Admin' });
    } catch (error) {
        console.error('Error fetching current admin:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// ADD PROJECT
// ==========================================
export const addProject = async (req, res) => {
    try {
        const { title, category, description, tech, liveUrl, githubUrl } = req.body;
        const image = req.file;

        // Validation check
        if (!title || !category || !description) {
            return res.status(400).json({ message: 'Title, category and description are required' });
        }
        let uploadedImage = "";
        // Upload image to cloud storage
        if (image) {
            uploadedImage = await UploadImage(image);
        }

        // Safe parsing for tech stack array
        const parsedTech = parseArrayInput(tech);

        const newProject = await Project.create({
            title: title.trim(),
            category: category.trim(),
            description: description.trim(),
            image: uploadedImage,
            tech: parsedTech,
            liveUrl: liveUrl?.trim() || "",
            githubUrl: githubUrl?.trim() || ""
        });

        return res.status(201).json({
            message: 'Project added successfully',
            project: newProject
        });
    } catch (error) {
        console.error('Error adding project:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};
// ==========================================
// ADD IN WORKING PROJECT
// ==========================================

export const addInWorkingProject = async (req, res) => {
    const { title, description, tech, liveUrl, githubUrl } = req.body;
    try {
        const image = req.file;
        if (!title?.trim() || !description?.trim() || !tech?.trim()) {
            return res.status(400).json({ message: 'Title, description and tech are required' });
        }
        let uploadedImage = "";
        if (image) {
            uploadedImage = await UploadImage(image);
        }
        const parsedTech = parseArrayInput(tech);
        const newInWorkingProject = await InWorkingProject.create({
            title: title.trim(),
            description: description.trim(),
            image: uploadedImage,
            tech: parsedTech,
            liveUrl: liveUrl?.trim() || "",
            githubUrl: githubUrl?.trim() || ""
        });
        return res.status(201).json(newInWorkingProject);
    } catch (error) {
        console.error('Error adding in working project:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

// ==========================================
// ADD CERTIFICATE
// ==========================================
export const addCertificate = async (req, res) => {
    try {
        const { title, issuer, date, expires, credentialId, credentialUrl, skills, logo } = req.body;

        const files = req.files || [];
        const primaryImage = files[0] || null;
        const secondImage = files[1] || null;

        if (!title || !issuer || !date || !primaryImage) {
            return res.status(400).json({ message: 'Title, issuer, date, and primary image are required' });
        }

        // Parallel Image Upload Optimization using Promise.all
        const uploadPromises = [UploadImage(primaryImage)];
        if (secondImage) {
            uploadPromises.push(UploadImage(secondImage));
        }

        const uploadedUrls = await Promise.all(uploadPromises);
        const uploadedImage1 = uploadedUrls[0];
        const uploadedImage2 = secondImage ? uploadedUrls[1] : (logo || uploadedImage1);

        const parsedSkills = parseArrayInput(skills);

        const newCertificate = await Certificate.create({
            title: title.trim(),
            issuer: issuer.trim(),
            date,
            expires: expires || null,
            credentialId: credentialId || null,
            credentialUrl: credentialUrl || null,
            image: uploadedImage1,
            skills: parsedSkills,
            logo: uploadedImage2
        });

        return res.status(201).json({
            message: 'Certificate added successfully',
            certificate: newCertificate
        });
    } catch (error) {
        console.error('Error adding certificate:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// ADD MESSAGE
// ==========================================
export const addMessage = async (req, res) => {
    try {
        const { name, subject, email, message, company } = req.body;

        // Honeypot field: real visitors never fill this hidden input, bots usually do.
        if (company?.trim()) {
            return res.status(201).json({ message: 'Message sent successfully' });
        }

        if (!name?.trim() || !subject?.trim() || !email?.trim() || !message?.trim()) {
            return res.status(400).json({ message: 'Name, subject, email and message are required' });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(email.trim())) {
            return res.status(400).json({ message: 'Please enter a valid email address' });
        }

        if (name.trim().length > 80 || subject.trim().length > 140 || message.trim().length > 5000) {
            return res.status(400).json({ message: 'Please keep your name, subject and message a little shorter.' });
        }

        const newMessage = await Message.create({
            name: name.trim(),
            subject: subject.trim(),
            email: email.trim(),
            message: message.trim()
        });

        return res.status(201).json({
            message: 'Message sent successfully',
            data: newMessage
        })
    } catch (error) {
        console.error('Error adding message:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
// ==========================================
// GET ALL MESSAGES
// ==========================================
export const getAllMessages = async (req, res) => {
    try {
        const messages = await Message.find().sort({ createdAt: -1 });
        return res.status(200).json(messages);
    } catch (error) {
        console.error('Error fetching messages:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};
// ==========================================
// GET ALL PROJECTS
// ==========================================
export const getAllProjects = async (req, res) => {
    try {
        const projects = await Project.find().sort({ createdAt: -1 });
        return res.status(200).json(projects);
    } catch (error) {
        console.error('Error fetching projects:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};
// ==========================================
// GET ALL IN-WORKING PROJECTS
// ==========================================

export const getAllInWorkingProjects = async (req, res) => {
    try {
        const inWorkingProjects = await InWorkingProject.find().sort({ createdAt: -1 });
        return res.status(200).json(inWorkingProjects);
    } catch (error) {
        console.error('Error fetching in working projects:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// GET ALL CERTIFICATES
// ==========================================
export const getAllCertificates = async (req, res) => {
    try {
        const certificates = await Certificate.find().sort({ createdAt: -1 });
        return res.status(200).json(certificates);
    } catch (error) {
        console.error('Error fetching certificates:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// UPDATE HERO SECTION
// ==========================================

export const updateHeroSection = async (req, res) => {
    try {
        const { avalaible, mainHeading, paragraph, autoWritingText } = req.body;
        if (typeof avalaible !== 'boolean' || !mainHeading?.trim() || !paragraph?.trim() || !autoWritingText?.trim()) {
            return res.status(400).json({ message: 'Availability, heading, paragraph and roles are required' });
        }
        const hero = await Hero.findOneAndUpdate({}, {
            avalaible,
            mainHeading: mainHeading.trim(),
            paragraph: paragraph.trim(),
            autoWritingText: autoWritingText.trim()
        }, { new: true, upsert: true, setDefaultsOnInsert: true });
        return res.status(200).json(hero);
    } catch (error) {
        console.error('Error updating hero section:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const getHeroSection = async (req, res) => {
    try {
        const hero = await Hero.findOne().sort({ _id: -1 });
        return res.status(200).json(hero);
    } catch (error) {
        console.error('Error fetching hero section:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const getPortfolioSections = async (req, res) => {
    try {
        const sections = await PortfolioSections.findOne().sort({ _id: -1 });
        return res.status(200).json(sections || {
            experiences: [],
            services: [],
            testimonials: [],
            faqs: [],
        });
    } catch (error) {
        console.error('Error fetching portfolio sections:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const updatePortfolioSections = async (req, res) => {
    try {
        const { experiences = [], services = [], testimonials = [], faqs = [] } = req.body;

        if (![experiences, services, testimonials, faqs].every(Array.isArray)) {
            return res.status(400).json({ message: 'All portfolio sections must be arrays' });
        }

        const validExperiences = experiences.every((item) =>
            item?.period?.trim() && item?.role?.trim() && item?.company?.trim() && item?.description?.trim());
        const validServices = services.every((item) => item?.title?.trim() && item?.description?.trim());
        const validTestimonials = testimonials.every((item) => item?.name?.trim() && item?.role?.trim() && item?.quote?.trim());
        const validFaqs = faqs.every((item) => item?.question?.trim() && item?.answer?.trim());

        if (!validExperiences || !validServices || !validTestimonials || !validFaqs) {
            return res.status(400).json({ message: 'Please complete every portfolio section item' });
        }

        const sections = await PortfolioSections.findOneAndUpdate({}, {
            experiences,
            services,
            testimonials,
            faqs,
        }, { new: true, upsert: true, setDefaultsOnInsert: true });

        return res.status(200).json(sections);
    } catch (error) {
        console.error('Error updating portfolio sections:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// LOGOUT
// ==========================================
export const adminLogout = async (req, res) => {
    try {
        res.clearCookie('token', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
            path: '/',
        });
        return res.status(200).json({ message: 'Logged out successfully' });
    } catch (error) {
        console.error('Error during logout:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// DASHBOARD STATS
// ==========================================
export const getAdminStats = async (req, res) => {
    try {
        const [projects, certificates, inWorkingProjects, messages, unreadMessages] = await Promise.all([
            Project.countDocuments(),
            Certificate.countDocuments(),
            InWorkingProject.countDocuments(),
            Message.countDocuments(),
            Message.countDocuments({ read: { $ne: true } }),
        ]);

        return res.status(200).json({
            projects,
            certificates,
            inWorkingProjects,
            messages,
            unreadMessages,
        });
    } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// UPDATE / DELETE PROJECT
// ==========================================
export const updateProject = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid project id' });
        }

        const project = await Project.findById(req.params.id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        const { title, category, description, tech, liveUrl, githubUrl } = req.body;

        if (title !== undefined) {
            if (!title.trim()) return res.status(400).json({ message: 'Title cannot be empty' });
            project.title = title.trim();
        }
        if (category !== undefined) {
            if (!category.trim()) return res.status(400).json({ message: 'Category cannot be empty' });
            project.category = category.trim();
        }
        if (description !== undefined) {
            if (!description.trim()) return res.status(400).json({ message: 'Description cannot be empty' });
            project.description = description.trim();
        }
        if (tech !== undefined) project.tech = parseArrayInput(tech);
        if (liveUrl !== undefined) project.liveUrl = liveUrl?.trim() || "";
        if (githubUrl !== undefined) project.githubUrl = githubUrl?.trim() || "";
        if (req.file) project.image = await UploadImage(req.file);

        await project.save();

        return res.status(200).json({
            message: 'Project updated successfully',
            project,
        });
    } catch (error) {
        console.error('Error updating project:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const deleteProject = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid project id' });
        }

        const project = await Project.findByIdAndDelete(req.params.id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        return res.status(200).json({ message: 'Project deleted successfully' });
    } catch (error) {
        console.error('Error deleting project:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// UPDATE / DELETE IN-WORKING PROJECT
// ==========================================
export const updateInWorkingProject = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid project id' });
        }

        const project = await InWorkingProject.findById(req.params.id);
        if (!project) {
            return res.status(404).json({ message: 'In-working project not found' });
        }

        const { title, description, tech, liveUrl, githubUrl } = req.body;

        if (title !== undefined) {
            if (!title.trim()) return res.status(400).json({ message: 'Title cannot be empty' });
            project.title = title.trim();
        }
        if (description !== undefined) {
            if (!description.trim()) return res.status(400).json({ message: 'Description cannot be empty' });
            project.description = description.trim();
        }
        if (tech !== undefined) project.tech = parseArrayInput(tech);
        if (liveUrl !== undefined) project.liveUrl = liveUrl?.trim() || "";
        if (githubUrl !== undefined) project.githubUrl = githubUrl?.trim() || "";
        if (req.file) project.image = await UploadImage(req.file);

        await project.save();

        return res.status(200).json({
            message: 'In-working project updated successfully',
            project,
        });
    } catch (error) {
        console.error('Error updating in-working project:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const deleteInWorkingProject = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid project id' });
        }

        const project = await InWorkingProject.findByIdAndDelete(req.params.id);
        if (!project) {
            return res.status(404).json({ message: 'In-working project not found' });
        }

        return res.status(200).json({ message: 'In-working project deleted successfully' });
    } catch (error) {
        console.error('Error deleting in-working project:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// UPDATE / DELETE CERTIFICATE
// ==========================================
export const updateCertificate = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid certificate id' });
        }

        const certificate = await Certificate.findById(req.params.id);
        if (!certificate) {
            return res.status(404).json({ message: 'Certificate not found' });
        }

        const { title, issuer, date, expires, credentialId, credentialUrl, skills, logo } = req.body;

        // Supports both shapes:
        //   upload.fields(...) -> { images: [file], logo: [file] }
        //   upload.array('images', 2) -> [file, file]
        const fileBag = req.files;
        const imageFile = Array.isArray(fileBag) ? fileBag[0] : fileBag?.images?.[0];
        const logoFile = Array.isArray(fileBag) ? fileBag[1] : fileBag?.logo?.[0];

        if (title !== undefined) {
            if (!title.trim()) return res.status(400).json({ message: 'Title cannot be empty' });
            certificate.title = title.trim();
        }
        if (issuer !== undefined) {
            if (!issuer.trim()) return res.status(400).json({ message: 'Issuer cannot be empty' });
            certificate.issuer = issuer.trim();
        }
        if (date !== undefined) certificate.date = date?.trim() || certificate.date;
        if (expires !== undefined) certificate.expires = expires?.trim() || null;
        if (credentialId !== undefined) certificate.credentialId = credentialId?.trim() || null;
        if (credentialUrl !== undefined) certificate.credentialUrl = credentialUrl?.trim() || null;
        if (skills !== undefined) certificate.skills = parseArrayInput(skills);

        if (imageFile) {
            certificate.image = await UploadImage(imageFile);
        }
        if (logoFile) {
            certificate.logo = await UploadImage(logoFile);
        } else if (logo !== undefined && logo.trim()) {
            certificate.logo = logo.trim();
        }

        await certificate.save();

        return res.status(200).json({
            message: 'Certificate updated successfully',
            certificate,
        });
    } catch (error) {
        console.error('Error updating certificate:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const deleteCertificate = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid certificate id' });
        }

        const certificate = await Certificate.findByIdAndDelete(req.params.id);
        if (!certificate) {
            return res.status(404).json({ message: 'Certificate not found' });
        }

        return res.status(200).json({ message: 'Certificate deleted successfully' });
    } catch (error) {
        console.error('Error deleting certificate:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

// ==========================================
// MESSAGE ACTIONS
// ==========================================
export const markMessageRead = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid message id' });
        }

        const message = await Message.findById(req.params.id);
        if (!message) {
            return res.status(404).json({ message: 'Message not found' });
        }

        const { read } = req.body;
        message.read = typeof read === 'boolean' ? read : !message.read;
        await message.save();

        return res.status(200).json({ message: 'Message updated successfully', data: message });
    } catch (error) {
        console.error('Error updating message:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};

export const deleteMessage = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: 'Invalid message id' });
        }

        const message = await Message.findByIdAndDelete(req.params.id);
        if (!message) {
            return res.status(404).json({ message: 'Message not found' });
        }

        return res.status(200).json({ message: 'Message deleted successfully' });
    } catch (error) {
        console.error('Error deleting message:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};