const mongoose = require('mongoose');
const { FEATURES } = require('../config/features');

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            trim: true
        },

        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            unique: true
        },

        password: {
            type: String,
            required: true
        },

        // 'admin' can see and manage every department, user and feature.
        // 'staff' only sees the features in `permissions`, for their own department.
        role: {
            type: String,
            enum: ['admin', 'staff'],
            default: 'staff'
        },

        // Kept for backward compatibility with data created before roles existed
        // (1 = admin). New code reads `role`.
        privilegeLevel: {
            type: Number
        },

        permissions: {
            type: [{ type: String, enum: FEATURES }],
            default: []
        },

        departmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department'
        },

        active: {
            type: Boolean,
            default: true
        },

        organizationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Organization',
            index: true
        }
    },

    {
        timestamps: true
    }
);

// Never send password hashes to the client
userSchema.set('toJSON', {
    transform: (doc, ret) => {
        delete ret.password;
        delete ret.__v;
        return ret;
    }
});

const User = mongoose.model('User', userSchema);
module.exports = User;
