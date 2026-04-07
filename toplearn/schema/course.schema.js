import mongoose from 'mongoose';

export const courseSchema = new mongoose.Schema(
    {
        title: String,
        url: { type: String, unique: true },
        discount: Number,
        instructor: String,
        duration: Number,
        price: String,
        videoCount: String,
        level: String,
        status: String,
        lastUpdated: String,
    },
    { timestamps: true }
);

export const Course = mongoose.model('Course', courseSchema);

