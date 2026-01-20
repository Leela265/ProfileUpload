const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const upload = require('../middleware/upload.middleware');
const uniqueEmail = require('../middleware/uniqueEmail.middleware');
const cloudinary = require('../config/cloudinary.config');

const dbPath = path.join(__dirname, '../db.json');

router.post('/signup', upload, uniqueEmail, async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const file = req.file;

        if (!file) return res.status(400).json({ error: "Profile image is required" });

        const streamUpload = (buffer) => {
            return new Promise((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream({ folder: 'profiles' }, (err, result) => {
                    if (err) reject(err);
                    else resolve(result);
                });
                stream.end(buffer);
            });
        };

        const result = await streamUpload(file.buffer);

        const data = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
        const newUser = {
            id: uuidv4(),
            name,
            email,
            password,
            profilePic: result.secure_url
        };

        data.users.push(newUser);
        fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));

        res.status(201).json({
            message: "User registered successfully",
            user: {
                id: newUser.id,
                name: newUser.name,
                email: newUser.email,
                profilePic: newUser.profilePic
            }
        });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
