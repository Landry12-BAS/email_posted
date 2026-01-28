# Quick Start Guide

## Installation Steps

**Recommended Node version:** Node **18 LTS** or **20 LTS**.  
On Windows, using very new Node versions (ex: Node 24) can cause native deps (like `better-sqlite3`) to fail unless you install Visual Studio C++ build tools.

1. **Install all dependencies:**
   ```bash
   npm run install:all
   ```

2. **Set up environment variables:**
   
   Create `server/.env`:
   ```env
   PORT=5000
   CLIENT_URL=http://localhost:3000
   JWT_SECRET=change-this-to-a-random-string
   ENCRYPTION_KEY=change-this-to-another-random-string
   ```
   
   Generate secure keys:
   ```bash
   # On Linux/Mac:
   openssl rand -hex 32
   
   # Or use any random string generator
   ```

3. **Start development servers:**
   ```bash
   npm run dev
   ```

4. **Access the application:**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## First Steps

1. **Register an account** at http://localhost:3000/register

2. **Add an Email Account:**
   - Go to "Email Accounts" in the sidebar
   - Click "Add Account"
   - Enter your SMTP credentials
   - For Gmail: Use an App Password (not your regular password)
   - Common providers are pre-configured

3. **Create a Contact List:**
   - Go to "Contacts"
   - Click "New List"
   - Add contacts manually or import CSV

4. **Create Your First Campaign:**
   - Go to "Campaigns"
   - Click "New Campaign"
   - Write your email
   - Select contact lists
   - Send!

## Gmail Setup

To use Gmail SMTP:

1. Enable 2-Step Verification in your Google Account
2. Go to Google Account → Security → App Passwords
3. Generate an app password for "Mail"
4. Use these settings:
   - SMTP Host: `smtp.gmail.com`
   - Port: `587`
   - Username: Your Gmail address
   - Password: The app password (not your regular password)
   - Secure: Yes (TLS)

## Troubleshooting

### Port already in use
- Change `PORT` in `server/.env`
- Update `CLIENT_URL` if needed

### Database errors
- Delete `server/data/email_posted.db` to reset
- Restart the server

### Email sending fails
- Verify SMTP credentials
- Check firewall/network settings
- For Gmail, ensure App Password is used
- Check spam folder for test emails

## Production Deployment

See README.md for deployment instructions to Bluehost or other hosting providers.




