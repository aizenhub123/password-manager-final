require('dotenv').config();
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

const app = express();
const port = process.env.PORT || 5001;

// Encryption setup
const algorithm = 'aes-256-cbc';
const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');

function encrypt(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decrypt(text) {
  try {
    const [ivHex, encryptedHex] = text.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const encryptedText = Buffer.from(encryptedHex, 'hex');
    const decipher = crypto.createDecipheriv(algorithm, key, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch (err) {
    console.error('Decryption failed:', err.message);
    return null;
  }
}

// Middleware
app.use(cors({
  origin: [
    'http://localhost:5173',
    'https://medventure-9cc22.web.app',
    'https://medventure-9cc22.firebaseapp.com'
  ],
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// JWT verification
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).send({ message: 'Unauthorized' });
  const token = authHeader.split(' ')[1];
  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {
    if (err) return res.status(401).send({ message: 'Unauthorized' });
    req.decoded = decoded;
    next();
  });
};

// MongoDB client
const client = new MongoClient(process.env.MONGO_URI, {
  serverApi: { version: ServerApiVersion.v1, strict: true, deprecationErrors: true },
  tlsAllowInvalidCertificates: true
});

// Nodemailer setup
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

async function run() {
  try {
    const passwordCollection = client.db('Password_Manager').collection('password');
    const otpCollection = client.db('Password_Manager').collection('otps');

    // Send OTP
    app.post('/send-otp', async (req, res) => {
      try {
        const { email } = req.body;
        if (!email) return res.status(400).send({ message: 'Email is required' });

        await otpCollection.deleteMany({ email });

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        await otpCollection.insertOne({ email, otp, expiresAt });

        const mailOptions = {
          from: process.env.EMAIL_USER,
          to: email,
          subject: 'Your OTP Code',
          text: `Your OTP code is: ${otp}. It expires in 5 minutes.`
        };

        await transporter.sendMail(mailOptions);
        res.send({ message: 'OTP sent successfully' });
      } catch (err) {
        console.error(err);
        res.status(500).send({ message: 'Failed to send OTP' });
      }
    });

    // Verify OTP
    app.post('/verify-otp', async (req, res) => {
      try {
        const { email, otp } = req.body;
        const storedOtp = await otpCollection.findOne({ email });

        if (!storedOtp) return res.status(400).send({ message: 'OTP not found' });
        if (storedOtp.otp !== otp) return res.status(400).send({ message: 'Invalid OTP' });
        if (new Date() > storedOtp.expiresAt) return res.status(400).send({ message: 'OTP expired' });

        const token = jwt.sign({ email }, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '1h' });
        await otpCollection.deleteOne({ email });

        res.send({ token });
      } catch (err) {
        console.error(err);
        res.status(500).send({ message: 'OTP verification failed' });
      }
    });

    // Save credentials
    app.post('/saveCredentials', verifyToken, async (req, res) => {
      try {
        const item = req.body;
        if (item.platform_password) item.platform_password = encrypt(item.platform_password);
        const result = await passwordCollection.insertOne(item);
        res.send(result);
      } catch (err) {
        console.error(err);
        res.status(500).send({ message: 'Failed to save credentials' });
      }
    });

    // Get all credentials
    app.get('/myCredentials/:email', verifyToken, async (req, res) => {
      try {
        const email = req.params.email;
        const items = await passwordCollection.find({ user_email: email }).toArray();
        items.forEach(i => {
          if (i.platform_password) i.platform_password = decrypt(i.platform_password);
        });
        res.send(items);
      } catch (err) {
        console.error(err);
        res.status(500).send({ message: 'Failed to fetch credentials' });
      }
    });

    // Get single credential
    app.get('/selectedPlatform/:id', verifyToken, async (req, res) => {
      try {
        const id = req.params.id;
        if (!ObjectId.isValid(id)) return res.status(400).send({ message: 'Invalid ID' });
        const item = await passwordCollection.findOne({ _id: new ObjectId(id) });
        if (!item) return res.status(404).send({ message: 'Item not found' });
        if (item.platform_password) item.platform_password = decrypt(item.platform_password);
        res.send(item);
      } catch (err) {
        console.error(err);
        res.status(500).send({ message: 'Failed to fetch credential' });
      }
    });

    // Update credential
    app.put('/updateCredentials/:id', verifyToken, async (req, res) => {
      try {
        const id = req.params.id;
        if (!ObjectId.isValid(id)) return res.status(400).send({ message: 'Invalid ID' });

        const updateInfo = req.body;
        const updatedItem = {
          $set: {
            platform_name: updateInfo.platform_name,
            platform_owner: updateInfo.platform_owner,
            platform_email: updateInfo.platform_email,
            platform_password: encrypt(updateInfo.platform_password)
          }
        };

        const result = await passwordCollection.updateOne(
          { _id: new ObjectId(id) },
          updatedItem
        );

        if (result.matchedCount === 0) return res.status(404).send({ message: 'Document not found' });

        res.send({ message: 'Update successful', result });
      } catch (err) {
        console.error(err);
        res.status(500).send({ message: 'Failed to update credential' });
      }
    });

    // Delete credential
    app.delete('/deletePlatformCredentials/:id', verifyToken, async (req, res) => {
      try {
        const id = req.params.id;
        if (!ObjectId.isValid(id)) return res.status(400).send({ message: 'Invalid ID' });

        const result = await passwordCollection.deleteOne({ _id: new ObjectId(id) });
        if (result.deletedCount === 0) return res.status(404).send({ message: 'Document not found' });

        res.send({ message: 'Delete successful', result });
      } catch (err) {
        console.error(err);
        res.status(500).send({ message: 'Failed to delete credential' });
      }
    });

    await client.db("admin").command({ ping: 1 });
    console.log("✅ Connected to MongoDB!");
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err);
  }
}
run().catch(console.error);

// Health check
app.get('/', (req, res) => res.send('Art and craft server is running'));

// Start server
app.listen(port, () => console.log(`🚀 Server running on port: ${port}`));
