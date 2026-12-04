import mongoose from 'mongoose'

const inWorkingProjectSchema = new mongoose.Schema({
    title: {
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
    }
}, { timestamps: true });

const InWorkingProject = mongoose.model('InWorkingProject', inWorkingProjectSchema);
export default InWorkingProject;