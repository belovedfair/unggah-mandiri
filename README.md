# UMS Thesis System

A web-based system for UMS students to upload their theses (Regular or OBE pathways) using a wizard-style interface.

## Prerequisites
- Node.js (v18+)
- MongoDB (Running locally on `127.0.0.1:27017` or configured via `.env`)

## Backend Setup
1. Open terminal and navigate to `backend`:
   ```bash
   cd backend
   ```
2. Install dependencies (should be installed already):
   ```bash
   npm install
   ```
3. Run the backend server:
   ```bash
   node server.js
   ```

## Frontend Setup
1. Open a new terminal and navigate to `frontend`:
   ```bash
   cd frontend
   ```
2. Install dependencies (should be installed already):
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Access the web app at `http://localhost:3000`

## Default Credentials
- Admin: Use the provided `seed.js` script to create an admin user if necessary. Or register directly.
- Student: Register using the UI.
