import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
    },
    category: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        required: true,
    },
    image: {
        type: String,
    },
    tech: {
        type: [String],
        default: [],
    },
    liveUrl: {
        type: String,
        default: "",
    },
    githubUrl: {
        type: String,
        default: "",
    },
}, { timestamps: true });

const Project = mongoose.model('Project', projectSchema);
export default Project;