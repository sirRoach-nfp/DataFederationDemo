require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const admin = require('firebase-admin');

const app = express();
app.use(cors());
app.use(express.json());


const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);


let firestore = null;
try {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    firestore = admin.firestore();
  } else if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    const serviceAccount = require(process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    firestore = admin.firestore();
  } else {
    console.log('No Firebase service account provided — Firestore fallback disabled.');
  }
} catch (err) {
  console.error('Failed to initialize Firebase Admin:', err);
  firestore = null;
}

// ---------- Login endpoint ----------
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password required' });
    }
    console.log("Checking supabase...")
 
    console.log("Passed email : ",email)
    const { data: sbData, error: sbError } = await supabase
      .from('users')
      .select('id, email, username, password')
      .eq('email', email)
      .limit(1);

    console.log("Checking supabase 2...", sbData)
    
    if (sbError) {
      console.error('Supabase query error:', sbError);
      console.log("Error line 62")
    
    }

    console.log("Checking supabase 3...")

    if (Array.isArray(sbData) && sbData.length > 0) {
      const user = sbData[0];
      console.log("Checking supabase 3.1 ", user)
   
      if (user.password === password) {
        return res.json({
          success: true,
          provider: 'supabase',
          user: { id: user.id, email: user.email, name: user.username || null },
        });
      } else {
     
        console.log("Error line 68")
        return res.status(401).json({ success: false, message: 'Invalid credentials' });
        
      }
    }

    console.log("Checking supabase 4...")

    // 2) Try firebase
    if (firestore) {
      const snapshot = await firestore.collection('users')
        .where('email', '==', email)
        .limit(1)
        .get();

      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        const user = doc.data();
        if (user.password === password) {
          return res.json({
            success: true,
            provider: 'firebase',
            user: { id: doc.id, email: user.email, name: user.username || null },
          });
        } else {
          return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
      }
    }


    return res.status(401).json({ success: false, message: 'Invalid credentials' });

  } catch (err) {
    console.error('Login endpoint error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});

// ---------- Start server ----------
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Auth server running on http://localhost:${PORT}`));
