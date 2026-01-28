# Local Deployment Guide

Follow these steps to deploy and run the Email Posted website locally on your machine.

## Prerequisites

Make sure you have installed:
- **Node.js 18+ (Node 20 LTS recommended)** - Download from [nodejs.org](https://nodejs.org/)
- **npm** (comes with Node.js)

**Important (Windows):** This project uses native Node modules (e.g. `better-sqlite3`). If you use very new Node versions (ex: Node 24), npm may try to compile them and fail unless you install **Visual Studio Build Tools**. To avoid this, use **Node 18 or Node 20 LTS**.

Verify installation:
```bash
node --version
npm --version
```

## Step-by-Step Deployment

### Step 1: Install Dependencies

Open a terminal/command prompt in the project root directory and run:

```bash
npm run install:all
```

This will install dependencies for:
- Root project
- Server (backend)
- Client (frontend)

**Note:** If you get an error, you can install them separately:
```bash
npm install
cd server
npm install
cd ../client
npm install
cd ..
```

### Step 2: Create Environment Variables File

Create a file named `.env` in the `server` folder with the following content:

**File location:** `server/.env`

```env
PORT=5000
CLIENT_URL=http://localhost:3000
JWT_SECRET=your-secret-key-change-in-production
ENCRYPTION_KEY=your-encryption-key-change-in-production
```

**Important:** For better security, generate random keys:
- On Windows PowerShell:
  ```powershell
  -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | % {[char]$_})
  ```
- Or use an online random string generator (32+ characters recommended)

### Step 3: Start the Development Servers

From the project root directory, run:

```bash
npm run dev
```

This command will start both:
- **Backend server** on `http://localhost:5000`
- **Frontend development server** on `http://localhost:3000`

You should see output indicating both servers are running.

### Step 4: Access the Application

1. Open your web browser
2. Navigate to: **http://localhost:3000**
3. You should see the login/register page

### Step 5: Create Your First Account

1. Click "Register" or navigate to `/register`
2. Create a new account with your email and password
3. Log in with your credentials

### Admin Panel

- **Admin URL**: `http://localhost:3000/admin/users`
- **Bootstrap rule**: the **first user** to register becomes an **admin** automatically (so there is always an initial admin).
- **If you already have users in your database and no admin**: you can reset the DB (see "Database Errors" below) or manually set an admin by updating the SQLite DB `server/data/email_posted.db` (set `users.is_admin = 1` for a user).

## First-Time Setup

After logging in:

1. **Add an Email Account:**
   - Go to "Email Accounts" in the sidebar
   - Click "Add Account"
   - Enter your SMTP credentials
   - For Gmail: Use an App Password (see Gmail Setup below)

2. **Create a Contact List:**
   - Go to "Contacts"
   - Click "New List"
   - Add contacts manually or import from CSV

3. **Create Your First Campaign:**
   - Go to "Campaigns"
   - Click "New Campaign"
   - Write your email using the rich text editor
   - Select contact lists
   - Send!

## Gmail SMTP Setup

To use Gmail for sending emails:

1. Enable 2-Step Verification in your Google Account
2. Go to Google Account → Security → App Passwords
3. Generate an app password for "Mail"
4. Use these SMTP settings:
   - **SMTP Host:** `smtp.gmail.com`
   - **Port:** `587`
   - **Username:** Your Gmail address
   - **Password:** The app password (NOT your regular password)
   - **Secure:** Yes (TLS)

## Troubleshooting

### Port Already in Use

If port 5000 or 3000 is already in use:

1. Change the port in `server/.env`:
   ```env
   PORT=5001
   CLIENT_URL=http://localhost:3001
   ```

2. Or stop the process using the port:
   - Windows: `netstat -ano | findstr :5000` then `taskkill /PID <pid> /F`

### Dependencies Not Installing

If you encounter errors during installation:

1. Delete `node_modules` folders:
   ```bash
   Remove-Item -Recurse -Force node_modules
   Remove-Item -Recurse -Force server/node_modules
   Remove-Item -Recurse -Force client/node_modules
   ```

2. Delete `package-lock.json` files and reinstall

3. Make sure you have Node.js 18+ installed

### Database Errors

If you see database-related errors:

1. Delete the database file: `server/data/email_posted.db`
2. Restart the server (it will create a new database)

### Email Sending Fails

- Verify your SMTP credentials are correct
- For Gmail, ensure you're using an App Password
- Check your firewall/network settings
- Check spam folder for test emails

### Frontend Not Connecting to Backend

- Verify the `CLIENT_URL` in `server/.env` matches your frontend URL
- Check that both servers are running
- Check browser console for CORS errors

## Running Servers Separately

If you prefer to run servers separately:

**Terminal 1 - Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```

## Stopping the Servers

Press `Ctrl + C` in the terminal where the servers are running to stop them.

## Next Steps

- Read the full README.md for more features
- Check QUICKSTART.md for quick reference
- Explore the codebase to customize the application

---

**Need Help?** Check the main README.md or QUICKSTART.md files for more information.
