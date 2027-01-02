import { config } from '../configuration/settings.js';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function looksLikeCreds(obj) {
    return obj && typeof obj === 'object' && (obj.me || obj.signedIdentityKey || obj.noiseKey || obj.signedPreKey);
}

async function authenticationn() {
    try {
        const sessionDir = path.join(__dirname, '..', '..', 'Session');
        const credsPath = path.join(sessionDir, 'creds.json');
        if (!fs.existsSync(sessionDir)) fs.mkdirSync(sessionDir, { recursive: true });

        let sessionData = String(config.session || process.env.SESSION || '').trim();
        if (!sessionData || sessionData === 'zokk' || sessionData === 'PASTE_YOUR_SESSION_ID_HERE') {
            return false;
        }

        // Strip any prefix like ULTRATECH~ if present
        if (sessionData.includes('~')) {
            sessionData = sessionData.split('~').pop().trim();
        }

        let decodedText;
        if (sessionData.startsWith('{')) {
            decodedText = sessionData;
        } else {
            const raw = Buffer.from(sessionData, 'base64');
            try {
                decodedText = zlib.gunzipSync(raw).toString('utf8');
            } catch {
                decodedText = raw.toString('utf8');
            }
        }

        const parsed = JSON.parse(decodedText);

        // If it's a multi-file bundle
        if (parsed && parsed.files && typeof parsed.files === 'object') {
            for (const [name, b64] of Object.entries(parsed.files)) {
                if (typeof b64 === 'string' && !name.includes('/') && !name.includes('..')) {
                    fs.writeFileSync(path.join(sessionDir, name), Buffer.from(b64, 'base64'));
                }
            }
            return true;
        }

        // If it's a standard creds.json string (eyJub2lzZUtleSI...)
        if (looksLikeCreds(parsed)) {
            fs.writeFileSync(credsPath, decodedText, 'utf8');
            return true;
        }

        return false;
    } catch (e) {
        console.log('❌ Session decode error:', e.message);
        return false;
    }
}

export default authenticationn;
