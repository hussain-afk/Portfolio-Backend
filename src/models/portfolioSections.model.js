import mongoose from 'mongoose';

const experienceSchema = new mongoose.Schema({
    period: { type: String, required: true },
    role: { type: String, required: true },
    company: { type: String, required: true },
    description: { type: String, required: true },
}, { _id: false });

const serviceSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
}, { _id: false });

const testimonialSchema = new mongoose.Schema({
    name: { type: String, required: true },
    role: { type: String, required: true },
    quote: { type: String, required: true },
}, { _id: false });

const faqSchema = new mongoose.Schema({
    question: { type: String, required: true },
    answer: { type: String, required: true },
}, { _id: false });

const portfolioSectionsSchema = new mongoose.Schema({
    experiences: { type: [experienceSchema], default: [] },
    services: { type: [serviceSchema], default: [] },
    testimonials: { type: [testimonialSchema], default: [] },
    faqs: { type: [faqSchema], default: [] },
}, { timestamps: true });

export default mongoose.model('PortfolioSections', portfolioSectionsSchema);
