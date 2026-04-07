import mongoose from 'mongoose';

export const jobSchema = new mongoose.Schema(
    {
        title: String,
        url: { type: String, unique: true },
        postedAt: String,
        company: String,
        location: String,
        contractType: String,
    },
    { timestamps: true }
);

export const Job = mongoose.model('Job', jobSchema);
